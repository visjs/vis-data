import { beforeEach, describe, it, vi } from "vitest";
import type { Mock } from "vitest";

import type { EventCallbacksWithAny } from "../src/data-interface.ts";
import { DataSet, DataView } from "../src/index.ts";

interface Item {
  whoami: number;
  payload: string;
}

type EventCallbacks = EventCallbacksWithAny<Item, "whoami">;

interface EventSpies {
  "*": Mock<EventCallbacks["*"]>;
  add: Mock<EventCallbacks["add"]>;
  remove: Mock<EventCallbacks["remove"]>;
  update: Mock<EventCallbacks["update"]>;
}

interface Spies {
  ds: EventSpies;
  under9: EventSpies;
  oddUnder9: EventSpies;
  empty: EventSpies;
}

describe("Data view chaining events", function (): void {
  let ds: DataSet<Item, "whoami">;
  let under9: DataView<Item, "whoami">;
  let oddUnder9: DataView<Item, "whoami">;
  let empty: DataView<Item, "whoami">;
  let spies: Spies;

  beforeEach(function (): void {
    const data = [
      { whoami: 0, payload: "#0" },
      { whoami: 1, payload: "#1" },
      { whoami: 2, payload: "#2" },
      { whoami: 3, payload: "#3" },
      { whoami: 4, payload: "#4" },
      { whoami: 5, payload: "#5" },
      { whoami: 6, payload: "#6" },
      { whoami: 7, payload: "#7" },
      { whoami: 8, payload: "#8" },
      { whoami: 9, payload: "#9" },
    ];

    spies = {
      ds: {
        "*": vi.fn<EventCallbacks["*"]>(),
        add: vi.fn<EventCallbacks["add"]>(),
        remove: vi.fn<EventCallbacks["remove"]>(),
        update: vi.fn<EventCallbacks["update"]>(),
      },
      under9: {
        "*": vi.fn<EventCallbacks["*"]>(),
        add: vi.fn<EventCallbacks["add"]>(),
        remove: vi.fn<EventCallbacks["remove"]>(),
        update: vi.fn<EventCallbacks["update"]>(),
      },
      oddUnder9: {
        "*": vi.fn<EventCallbacks["*"]>(),
        add: vi.fn<EventCallbacks["add"]>(),
        remove: vi.fn<EventCallbacks["remove"]>(),
        update: vi.fn<EventCallbacks["update"]>(),
      },
      empty: {
        "*": vi.fn<EventCallbacks["*"]>(),
        add: vi.fn<EventCallbacks["add"]>(),
        remove: vi.fn<EventCallbacks["remove"]>(),
        update: vi.fn<EventCallbacks["update"]>(),
      },
    };

    ds = new DataSet<Item, "whoami">(data, { fieldId: "whoami" });

    under9 = new DataView<Item, "whoami">(ds, {
      filter: (item): boolean => item.whoami < 9,
    });

    oddUnder9 = new DataView<Item, "whoami">(under9, {
      filter: (item): boolean => item.whoami % 2 !== 0,
    });

    empty = new DataView<Item, "whoami">(oddUnder9, {
      filter: (item): boolean => item.whoami % 2 === 0,
    });
  });

  function attachSpies(): void {
    ds.on("*", spies.ds["*"]);
    ds.on("add", spies.ds["add"]);
    ds.on("remove", spies.ds["remove"]);
    ds.on("update", spies.ds["update"]);
    under9.on("*", spies.under9["*"]);
    under9.on("add", spies.under9["add"]);
    under9.on("remove", spies.under9["remove"]);
    under9.on("update", spies.under9["update"]);
    oddUnder9.on("*", spies.oddUnder9["*"]);
    oddUnder9.on("add", spies.oddUnder9["add"]);
    oddUnder9.on("remove", spies.oddUnder9["remove"]);
    oddUnder9.on("update", spies.oddUnder9["update"]);
    empty.on("*", spies.empty["*"]);
    empty.on("add", spies.empty["add"]);
    empty.on("remove", spies.empty["remove"]);
    empty.on("update", spies.empty["update"]);
  }

  function detachSpies(): void {
    ds.off("*", spies.ds["*"]);
    ds.off("add", spies.ds["add"]);
    ds.off("remove", spies.ds["remove"]);
    ds.off("update", spies.ds["update"]);
    under9.off("*", spies.under9["*"]);
    under9.off("add", spies.under9["add"]);
    under9.off("remove", spies.under9["remove"]);
    under9.off("update", spies.under9["update"]);
    oddUnder9.off("*", spies.oddUnder9["*"]);
    oddUnder9.off("add", spies.oddUnder9["add"]);
    oddUnder9.off("remove", spies.oddUnder9["remove"]);
    oddUnder9.off("update", spies.oddUnder9["update"]);
    empty.off("*", spies.empty["*"]);
    empty.off("add", spies.empty["add"]);
    empty.off("remove", spies.empty["remove"]);
    empty.off("update", spies.empty["update"]);
  }

  function runMutationScenario(): void {
    // Before attachSpies(): these mutations must not be recorded.
    ds.add({ whoami: -41, payload: "#-41" });
    ds.update({ whoami: -41, payload: "new -41" });
    ds.remove(-41);

    attachSpies();

    ds.add({ whoami: 20, payload: "#20" }, "A1");
    ds.add([
      { whoami: -22, payload: "#-22" },
      { whoami: -21, payload: "#-21" },
    ]);
    ds.update({ whoami: -22, payload: "new -22" }, "U1");
    ds.update(
      [
        { whoami: 20, payload: "new 20" },
        { whoami: -21, payload: "new -21" },
        { whoami: -23, payload: "new -23" },
      ],
      "U2",
    );
    ds.remove(42, "this doesn‘t exist");
    ds.remove(-21);
    ds.remove([20, -22], "R2");

    detachSpies();

    // After detachSpies(): these mutations must not be recorded.
    ds.add({ whoami: -43, payload: "#-43" });
    ds.update({ whoami: -43, payload: "new -43" });
    ds.remove(-43);
  }

  beforeEach(runMutationScenario);

  it("ignores mutations before the spies are attached", function ({
    expect,
  }): void {
    expect(spies.ds["*"]).toHaveBeenCalledTimes(7);
    const recordedItems = spies.ds["*"].mock.calls.flatMap(
      (call) => call[1].items,
    );
    expect(recordedItems).not.toContain(-41);
  });

  it("records the expected number of events per view", function ({
    expect,
  }): void {
    expect(spies.ds["*"]).toHaveBeenCalledTimes(7);
    expect(spies.under9["*"]).toHaveBeenCalledTimes(6);
    expect(spies.oddUnder9["*"]).toHaveBeenCalledTimes(4);
    expect(spies.empty["*"]).toHaveBeenCalledTimes(0);
  });

  it("applies all mutations to the data set", function ({ expect }): void {
    expect(ds.getIds()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -23]);
    expect(ds.get(-23)).toEqual({ whoami: -23, payload: "new -23" });
  });

  it("detaching the spies stops the recording", function ({ expect }): void {
    ds.add({ whoami: -44, payload: "#-44" });
    expect(spies.ds["*"]).toHaveBeenCalledTimes(7);
    expect(spies.under9["*"]).toHaveBeenCalledTimes(6);
  });

  it("ignores mutations after the spies are detached", function ({
    expect,
  }): void {
    expect(spies.ds["*"]).toHaveBeenCalledTimes(7);
    const recordedItems = spies.ds["*"].mock.calls.flatMap(
      (call) => call[1].items,
    );
    expect(recordedItems).not.toContain(-43);
  });

  describe("Data set", function (): void {
    describe("*", function (): void {
      it("should be called 7 times", function ({ expect }): void {
        expect(spies.ds["*"]).toHaveBeenCalledTimes(7);
      });
      it("call #1", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[0]).toEqual([
          "add",
          { items: [20] },
          "A1",
        ]);
      });
      it("call #2", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[1]).toEqual([
          "add",
          { items: [-22, -21] },
          null,
        ]);
      });
      it("call #3", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[2]).toEqual([
          "update",
          {
            items: [-22],
            data: [{ whoami: -22, payload: "new -22" }],
            oldData: [{ whoami: -22, payload: "#-22" }],
          },
          "U1",
        ]);
      });
      it("call #4", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[3]).toEqual([
          "add",
          { items: [-23] },
          "U2",
        ]);
      });
      it("call #5", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[4]).toEqual([
          "update",
          {
            items: [20, -21],
            data: [
              { whoami: 20, payload: "new 20" },
              { whoami: -21, payload: "new -21" },
            ],
            oldData: [
              { whoami: 20, payload: "#20" },
              { whoami: -21, payload: "#-21" },
            ],
          },
          "U2",
        ]);
      });
      it("call #6", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[5]).toEqual([
          "remove",
          {
            items: [-21],
            oldData: [{ whoami: -21, payload: "new -21" }],
          },
          null,
        ]);
      });
      it("call #7", function ({ expect }): void {
        expect(spies.ds["*"].mock.calls[6]).toEqual([
          "remove",
          {
            items: [20, -22],
            oldData: [
              { whoami: 20, payload: "new 20" },
              { whoami: -22, payload: "new -22" },
            ],
          },
          "R2",
        ]);
      });
    });

    describe("add", function (): void {
      it("should be called 3 times", function ({ expect }): void {
        expect(spies.ds["add"]).toHaveBeenCalledTimes(3);
      });
      it("add #1 is * #1", function ({ expect }): void {
        expect(spies.ds["add"].mock.calls[0]).toEqual(
          spies.ds["*"].mock.calls[0],
        );
      });
      it("add #2 is * #2", function ({ expect }): void {
        expect(spies.ds["add"].mock.calls[1]).toEqual(
          spies.ds["*"].mock.calls[1],
        );
      });
      it("add #3 is * #4", function ({ expect }): void {
        expect(spies.ds["add"].mock.calls[2]).toEqual(
          spies.ds["*"].mock.calls[3],
        );
      });
    });

    describe("remove", function (): void {
      it("should be called 2 times", function ({ expect }): void {
        expect(spies.ds["remove"]).toHaveBeenCalledTimes(2);
      });
      it("remove #1 is * #6", function ({ expect }): void {
        expect(spies.ds["remove"].mock.calls[0]).toEqual(
          spies.ds["*"].mock.calls[5],
        );
      });
      it("remove #2 is * #7", function ({ expect }): void {
        expect(spies.ds["remove"].mock.calls[1]).toEqual(
          spies.ds["*"].mock.calls[6],
        );
      });
    });

    describe("update", function (): void {
      it("should be called 2 times", function ({ expect }): void {
        expect(spies.ds["update"]).toHaveBeenCalledTimes(2);
      });
      it("update #1 is * #3", function ({ expect }): void {
        expect(spies.ds["update"].mock.calls[0]).toEqual(
          spies.ds["*"].mock.calls[2],
        );
      });
      it("update #2 is * #5", function ({ expect }): void {
        expect(spies.ds["update"].mock.calls[1]).toEqual(
          spies.ds["*"].mock.calls[4],
        );
      });
    });
  });

  describe("Data view with ids < 9", function (): void {
    describe("*", function (): void {
      it("should be called 6 times", function ({ expect }): void {
        expect(spies.under9["*"]).toHaveBeenCalledTimes(6);
      });
      it("call #1", function ({ expect }): void {
        expect(spies.under9["*"].mock.calls[0]).toEqual([
          "add",
          { items: [-22, -21] },
          null,
        ]);
      });
      it("call #2", function ({ expect }): void {
        expect(spies.under9["*"].mock.calls[1]).toEqual([
          "update",
          {
            items: [-22],
            data: [{ whoami: -22, payload: "new -22" }],
            oldData: [{ whoami: -22, payload: "#-22" }],
          },
          "U1",
        ]);
      });
      it("call #3", function ({ expect }): void {
        expect(spies.under9["*"].mock.calls[2]).toEqual([
          "add",
          { items: [-23] },
          "U2",
        ]);
      });
      it("call #4", function ({ expect }): void {
        expect(spies.under9["*"].mock.calls[3]).toEqual([
          "update",
          {
            items: [-21],
            data: [{ whoami: -21, payload: "new -21" }],
            oldData: [{ whoami: -21, payload: "#-21" }],
          },
          "U2",
        ]);
      });
      it("call #5", function ({ expect }): void {
        expect(spies.under9["*"].mock.calls[4]).toEqual([
          "remove",
          {
            items: [-21],
            oldData: [{ whoami: -21, payload: "new -21" }],
          },
          null,
        ]);
      });
      it("call #6", function ({ expect }): void {
        expect(spies.under9["*"].mock.calls[5]).toEqual([
          "remove",
          {
            items: [-22],
            oldData: [{ whoami: -22, payload: "new -22" }],
          },
          "R2",
        ]);
      });
    });

    describe("add", function (): void {
      it("should be called 2 times", function ({ expect }): void {
        expect(spies.under9["add"]).toHaveBeenCalledTimes(2);
      });
      it("add #1 is * #1", function ({ expect }): void {
        expect(spies.under9["add"].mock.calls[0]).toEqual(
          spies.under9["*"].mock.calls[0],
        );
      });
      it("add #2 is * #3", function ({ expect }): void {
        expect(spies.under9["add"].mock.calls[1]).toEqual(
          spies.under9["*"].mock.calls[2],
        );
      });
    });

    describe("remove", function (): void {
      it("should be called 2 times", function ({ expect }): void {
        expect(spies.under9["remove"]).toHaveBeenCalledTimes(2);
      });
      it("remove #1 is * #5", function ({ expect }): void {
        expect(spies.under9["remove"].mock.calls[0]).toEqual(
          spies.under9["*"].mock.calls[4],
        );
      });
      it("remove #2 is * #6", function ({ expect }): void {
        expect(spies.under9["remove"].mock.calls[1]).toEqual(
          spies.under9["*"].mock.calls[5],
        );
      });
    });

    describe("update", function (): void {
      it("should be called 2 times", function ({ expect }): void {
        expect(spies.under9["update"]).toHaveBeenCalledTimes(2);
      });
      it("update #1 is * #2", function ({ expect }): void {
        expect(spies.under9["update"].mock.calls[0]).toEqual(
          spies.under9["*"].mock.calls[1],
        );
      });
      it("update #2 is * #4", function ({ expect }): void {
        expect(spies.under9["update"].mock.calls[1]).toEqual(
          spies.under9["*"].mock.calls[3],
        );
      });
    });
  });

  describe("Data view with odd ids < 9", function (): void {
    describe("*", function (): void {
      it("should be called 4 times", function ({ expect }): void {
        expect(spies.oddUnder9["*"]).toHaveBeenCalledTimes(4);
      });
      it("call #1", function ({ expect }): void {
        expect(spies.oddUnder9["*"].mock.calls[0]).toEqual([
          "add",
          { items: [-21] },
          null,
        ]);
      });
      it("call #2", function ({ expect }): void {
        expect(spies.oddUnder9["*"].mock.calls[1]).toEqual([
          "add",
          { items: [-23] },
          "U2",
        ]);
      });
      it("call #3", function ({ expect }): void {
        expect(spies.oddUnder9["*"].mock.calls[2]).toEqual([
          "update",
          {
            items: [-21],
            data: [{ whoami: -21, payload: "new -21" }],
            oldData: [{ whoami: -21, payload: "#-21" }],
          },
          "U2",
        ]);
      });
      it("call #4", function ({ expect }): void {
        expect(spies.oddUnder9["*"].mock.calls[3]).toEqual([
          "remove",
          {
            items: [-21],
            oldData: [{ whoami: -21, payload: "new -21" }],
          },
          null,
        ]);
      });
    });

    describe("add", function (): void {
      it("should be called 2 times", function ({ expect }): void {
        expect(spies.oddUnder9["add"]).toHaveBeenCalledTimes(2);
      });
      it("add #1 is * #1", function ({ expect }): void {
        expect(spies.oddUnder9["add"].mock.calls[0]).toEqual(
          spies.oddUnder9["*"].mock.calls[0],
        );
      });
      it("add #2 is * #2", function ({ expect }): void {
        expect(spies.oddUnder9["add"].mock.calls[1]).toEqual(
          spies.oddUnder9["*"].mock.calls[1],
        );
      });
    });

    describe("remove", function (): void {
      it("should be called once", function ({ expect }): void {
        expect(spies.oddUnder9["remove"]).toHaveBeenCalledTimes(1);
      });
      it("remove #1 is * #4", function ({ expect }): void {
        expect(spies.oddUnder9["remove"].mock.calls[0]).toEqual(
          spies.oddUnder9["*"].mock.calls[3],
        );
      });
    });

    describe("update", function (): void {
      it("should be called once", function ({ expect }): void {
        expect(spies.oddUnder9["update"]).toHaveBeenCalledTimes(1);
      });
      it("update #1 is * #3", function ({ expect }): void {
        expect(spies.oddUnder9["update"].mock.calls[0]).toEqual(
          spies.oddUnder9["*"].mock.calls[2],
        );
      });
    });
  });

  describe("Empty data view", function (): void {
    describe("*", function (): void {
      it("should be called 0 times", function ({ expect }): void {
        expect(spies.empty["*"]).toHaveBeenCalledTimes(0);
      });
    });

    describe("add", function (): void {
      it("should be called 0 times", function ({ expect }): void {
        expect(spies.empty["add"]).toHaveBeenCalledTimes(0);
      });
    });

    describe("remove", function (): void {
      it("should be called 0 times", function ({ expect }): void {
        expect(spies.empty["remove"]).toHaveBeenCalledTimes(0);
      });
    });

    describe("update", function (): void {
      it("should be called 0 times", function ({ expect }): void {
        expect(spies.empty["update"]).toHaveBeenCalledTimes(0);
      });
    });
  });
});
