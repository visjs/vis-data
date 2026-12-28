import { describe, it, vi } from "vitest";

import type { Id } from "../src/data-interface.ts";
import { DataSet, DataView } from "../src/index.ts";

interface Item {
  id: number;
  v: number;
  group: string;
}

describe("Field selection", function (): void {
  const ds = new DataSet<Item>([
    { id: 1, v: 3, group: "a" },
    { id: 2, v: 1, group: "a" },
    { id: 3, v: 2, group: "b" },
  ]);

  describe("get", function (): void {
    const fields = { v: "value" };

    it("filters and sorts original items before renaming fields", function ({
      expect,
    }): void {
      expect(
        ds.get({ fields, filter: (item) => item.group === "a", order: "v" }),
      ).toEqual([{ value: 1 }, { value: 3 }]);
      expect(ds.get(1)).toEqual({ id: 1, v: 3, group: "a" });
    });

    it("renames fields for a single id and keeps missing fields", function ({
      expect,
    }): void {
      expect(
        ds.get(1, { fields: { v: "value", missing: "other" } }),
      ).toStrictEqual({
        value: 3,
        other: undefined,
      });
      expect(ds.get(1, { fields: ["missing"] })).toStrictEqual({
        missing: undefined,
      });
      expect(ds.get(99, { fields })).toBeNull();
    });

    it("renames fields for requested ids in order, skipping missing ids", function ({
      expect,
    }): void {
      expect(ds.get([2, 99, 1], { fields })).toEqual([
        { value: 1 },
        { value: 3 },
      ]);
    });

    it("keys object results by the original ids when omitted", function ({
      expect,
    }): void {
      const options = { fields: ["v"], returnType: "Object" as const };
      expect(ds.get(options)).toEqual({
        1: { v: 3 },
        2: { v: 1 },
        3: { v: 2 },
      });
      expect(ds.get([2, 99, 1], options)).toEqual({
        1: { v: 3 },
        2: { v: 1 },
      });
      expect(ds.get(1, options)).toEqual({ 1: { v: 3 } });
    });

    it("keeps the original keys even when another field becomes id", function ({
      expect,
    }): void {
      const options = {
        fields: { id: "key", v: "id" },
        returnType: "Object" as const,
      };
      expect(ds.get(options)).toEqual({
        1: { key: 1, id: 3 },
        2: { key: 2, id: 1 },
        3: { key: 3, id: 2 },
      });
      expect(ds.get([2, 3], options)).toEqual({
        2: { key: 2, id: 1 },
        3: { key: 3, id: 2 },
      });
      expect(ds.get(2, options)).toEqual({ 2: { key: 2, id: 1 } });
    });

    it("returns zero or one entry for a single id in object mode", function ({
      expect,
    }): void {
      expect(ds.get(1, { returnType: "Object" })).toEqual({
        1: ds.get(1),
      });
      expect(ds.get(99, { fields, returnType: "Object" })).toEqual({});
      expect(
        ds.get(1, { fields, returnType: "Object", filter: () => false }),
      ).toEqual({});
    });
  });

  describe.for([
    { fields: ["v"], first: { v: 3 }, second: { v: 1 }, third: { v: 2 } },
    {
      fields: { v: "value" },
      first: { value: 3 },
      second: { value: 1 },
      third: { value: 2 },
    },
  ])("$fields", function ({ fields, first, second, third }): void {
    it("map passes selected fields to the callback", function ({
      expect,
    }): void {
      expect(ds.map((item) => item, { fields })).toEqual([
        first,
        second,
        third,
      ]);
    });

    it("map filters originals and orders mapped results", function ({
      expect,
    }): void {
      expect(
        ds.map((item, id) => ({ item, rank: -Number(id) }), {
          fields,
          filter: (item) => item.group === "a",
          order: "rank",
        }),
      ).toEqual([
        { item: second, rank: -2 },
        { item: first, rank: -1 },
      ]);
    });

    it("forEach passes selected fields and original ids", function ({
      expect,
    }): void {
      const callback = vi.fn<(item: Item, id: Id) => void>();
      ds.forEach(callback, { fields });
      expect(callback.mock.calls).toEqual([
        [first, 1],
        [second, 2],
        [third, 3],
      ]);
    });

    it("forEach filters and orders originals before selecting fields", function ({
      expect,
    }): void {
      const callback = vi.fn<(item: Item, id: Id) => void>();
      ds.forEach(callback, {
        fields,
        filter: (item) => item.group === "a",
        order: (a, b) => b.id - a.id,
      });
      expect(callback.mock.calls).toEqual([
        [second, 2],
        [first, 1],
      ]);
    });
  });

  it("uses a custom fieldId for object keys and callback ids", function ({
    expect,
  }): void {
    const data = new DataSet(
      [
        { key: "a", v: 3 },
        { key: "b", v: 1 },
      ],
      { fieldId: "key" },
    );
    const fields = { key: "name", v: "value" };
    expect(data.get({ fields, returnType: "Object" })).toEqual({
      a: { name: "a", value: 3 },
      b: { name: "b", value: 1 },
    });
    expect(data.map((item, id) => [item, id], { fields: ["v"] })).toEqual([
      [{ v: 3 }, "a"],
      [{ v: 1 }, "b"],
    ]);
    const callback =
      vi.fn<(item: { key: string; v: number }, id: Id) => void>();
    data.forEach(callback, { fields, order: "v" });
    expect(callback.mock.calls).toEqual([
      [{ name: "b", value: 1 }, "b"],
      [{ name: "a", value: 3 }, "a"],
    ]);
  });

  describe("DataView", function (): void {
    const view = new DataView(ds, {
      filter: (item) => item.group === "a",
      fields: { v: "value" },
    });

    it("applies default fields after combining filters", function ({
      expect,
    }): void {
      expect(view.get({ returnType: "Object" })).toEqual({
        1: { value: 3 },
        2: { value: 1 },
      });
      expect(
        view.map((item) => item, { filter: (item) => item.v > 1 }),
      ).toEqual([{ value: 3 }]);
      const callback = vi.fn<(item: Item, id: Id) => void>();
      view.forEach(callback, { order: "v" });
      expect(callback.mock.calls).toEqual([
        [{ value: 1 }, 2],
        [{ value: 3 }, 1],
      ]);
    });

    it("forwards per-call fields through chained views", function ({
      expect,
    }): void {
      const nested = new DataView(view);
      expect(nested.get(1, { fields: ["v"], returnType: "Object" })).toEqual({
        1: { v: 3 },
      });
      expect(nested.map((item) => item, { fields: ["v"], order: "v" })).toEqual(
        [{ v: 1 }, { v: 3 }],
      );
      const callback = vi.fn<(item: Item, id: Id) => void>();
      nested.forEach(callback, {
        fields: { v: "score" },
        filter: (item) => item.v > 1,
      });
      expect(callback.mock.calls).toEqual([[{ score: 3 }, 1]]);
    });
  });
});
