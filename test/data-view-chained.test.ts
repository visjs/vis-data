import { describe, it, vi } from "vitest";

import type { Id } from "../src/data-interface.ts";
import { DataSet, DataView } from "../src/index.ts";

interface Item {
  whoami: number;
  payload: { foo: string; bar: number };
}

describe("Data view chaining", function (): void {
  describe("DV3 → DV2 → DV1 → DS", function (): void {
    const data = [
      { whoami: 0, payload: { foo: "#0", bar: 0 } },
      { whoami: 1, payload: { foo: "#1", bar: 1 } },
      { whoami: 2, payload: { foo: "#2", bar: 2 } },
      { whoami: 3, payload: { foo: "#3", bar: 3 } },
      { whoami: 4, payload: { foo: "#4", bar: 4 } },
      { whoami: 5, payload: { foo: "#5", bar: 5 } },
      { whoami: 6, payload: { foo: "#6", bar: 6 } },
      { whoami: 7, payload: { foo: "#7", bar: 7 } },
      { whoami: 8, payload: { foo: "#8", bar: 8 } },
      { whoami: 9, payload: { foo: "#9", bar: 9 } },
    ];

    const ds = new DataSet<Item, "whoami">(data, { fieldId: "whoami" });
    const dv1 = new DataView<Item, "whoami">(ds, {
      filter: (item): boolean => item.whoami < 9,
    });
    const dv2 = new DataView<Item, "whoami">(dv1, {
      filter: (item): boolean => item.whoami % 2 !== 0,
    });
    const dv3 = new DataView<Item, "whoami">(dv2, {
      filter: (item): boolean => item.whoami % 2 === 0,
    });

    it(".length", function ({ expect }): void {
      expect(ds.length, "Data set").toBe(10);
      expect(dv1.length, "Data view 1").toBe(9);
      expect(dv2.length, "Data view 2").toBe(4);
      expect(dv3.length, "Data view 3").toBe(0);
    });

    it(".getIds", function ({ expect }): void {
      expect(ds.getIds(), "The data set should contain all 10 items.").toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);
      expect(
        dv1.getIds(),
        "The 1st data view should filter item.whoami < 9.",
      ).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      expect(
        dv2.getIds(),
        "The 2nd data view should get only odd ids from the 1st data view.",
      ).toEqual([1, 3, 5, 7]);
      expect(
        dv3.getIds(),
        "The 3rd data view should get even ids from the 2nd data view (there are none).",
      ).toEqual([]);
    });

    it(".get", function ({ expect }): void {
      expect(ds.get(3), "Data set").toEqual(data[3]);
      expect(dv1.get(3), "Data view 1").toEqual(data[3]);
      expect(dv2.get(3), "Data view 2").toEqual(data[3]);
      expect(dv3.get(3), "Data view 3").toBeNull();
    });

    it(".getDataSet", function ({ expect }): void {
      expect(ds.getDataSet(), "Data set").toBe(ds);
      expect(dv1.getDataSet(), "Data view 1").toBe(ds);
      expect(dv2.getDataSet(), "Data view 2").toBe(ds);
      expect(dv3.getDataSet(), "Data view 3").toBe(ds);
    });

    it(".forEach", function ({ expect }): void {
      const spyDS = vi.fn<(item: Item, id: Id) => void>();
      const spyDV1 = vi.fn<(item: Item, id: Id) => void>();
      const spyDV2 = vi.fn<(item: Item, id: Id) => void>();
      const spyDV3 = vi.fn<(item: Item, id: Id) => void>();

      ds.forEach(spyDS);
      expect(spyDS, "Data set").toHaveBeenCalledTimes(10);

      dv1.forEach(spyDV1);
      expect(spyDV1, "Data view 1").toHaveBeenCalledTimes(9);

      dv2.forEach(spyDV2);
      expect(spyDV2, "Data view 2").toHaveBeenCalledTimes(4);

      dv3.forEach(spyDV3);
      expect(spyDV3, "Data view 3").toHaveBeenCalledTimes(0);
    });

    it(".map", function ({ expect }): void {
      const convert = (item: Item): string => item.payload.foo;
      const spyDS = vi.fn<(item: Item, id: Id) => string>(convert);
      const spyDV1 = vi.fn<(item: Item, id: Id) => string>(convert);
      const spyDV2 = vi.fn<(item: Item, id: Id) => string>(convert);
      const spyDV3 = vi.fn<(item: Item, id: Id) => string>(convert);

      const dsResult = ds.map(spyDS);
      expect(spyDS, "Data set").toHaveBeenCalledTimes(10);
      expect(dsResult, "Data set").toEqual([
        "#0",
        "#1",
        "#2",
        "#3",
        "#4",
        "#5",
        "#6",
        "#7",
        "#8",
        "#9",
      ]);

      const dv1Result = dv1.map(spyDV1);
      expect(spyDV1, "Data view 1").toHaveBeenCalledTimes(9);
      expect(dv1Result, "Data view 1").toEqual([
        "#0",
        "#1",
        "#2",
        "#3",
        "#4",
        "#5",
        "#6",
        "#7",
        "#8",
      ]);

      const dv2Result = dv2.map(spyDV2);
      expect(spyDV2, "Data view 2").toHaveBeenCalledTimes(4);
      expect(dv2Result, "Data view 2").toEqual(["#1", "#3", "#5", "#7"]);

      const dv3Result = dv3.map(spyDV3);
      expect(spyDV3, "Data view 3").toHaveBeenCalledTimes(0);
      expect(dv3Result, "Data view 3").toEqual([]);
    });
  });
});
