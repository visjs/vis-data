import { describe, it, vi } from "vitest";

import type { Id } from "../src/data-interface.ts";
import { DataSet, DataStream, DataView } from "../src/index.ts";

interface CreateDataStreamRet<Item> {
  stream: DataStream<Item>;
  update: (id: Id, item: Item) => void;
  pop: () => void;
}

const pairById = ([a]: [Id, any], [b]: [Id, any]): number =>
  `${a}`.localeCompare(`${b}`);
const itemById = ({ id: a }: { id: Id }, { id: b }: { id: Id }): number =>
  `${a}`.localeCompare(`${b}`);

const testStreamAPI = function (
  createDataStream: <Item extends { id: number }>(
    data: readonly [Id, Item][],
  ) => CreateDataStreamRet<Item>,
): void {
  function testStreamReuse<T extends { id: number }>({
    data,
    updateArgs,
    streamCallback,
  }: {
    data: [Id, T][];
    updateArgs?: [Id, T];
    streamCallback: (stream: DataStream<T>) => DataStream<unknown>;
  }): void {
    describe("Reuse", function (): void {
      it("Double iteration", function ({ expect }): void {
        const { stream } = createDataStream(data);

        const stream2 = streamCallback(stream);
        const first = [...stream2];
        const second = [...stream2];

        expect(
          [...stream],
          "The original stream shouldn’t be used up.",
        ).toHaveLength(data.length);
        expect(
          second.length,
          "The processed stream shouldn’t be used up.",
        ).toBe(first.length);
      });

      it("Reiteration after data removals", function ({ expect }): void {
        const { stream, pop } = createDataStream(data);
        const stream2 = streamCallback(stream);

        let prev = [...stream2].length;

        for (let i = 0; i < data.length; ++i) {
          pop();
          const curr = [...stream2].length;
          expect(curr).toBeLessThanOrEqual(prev);
          prev = curr;
        }

        expect(prev).toBe(0);
      });

      it("Reiteration after data update", function ({ expect }): void {
        const { stream, update, pop } = createDataStream(data);
        const stream2 = streamCallback(stream);

        const before = [...stream2];
        if (updateArgs) {
          update(...updateArgs);
        } else {
          pop();
        }
        const after = [...stream2];

        // Warning: the updateArgs content has to change the callback return value.
        expect(
          after,
          "If the source is changed the stream should work with the new data.",
        ).not.toEqual(before);
      });
    });
  }

  function testValueReuse<T extends { id: number }>({
    data,
    valueCallback,
  }: {
    data: [Id, T][];
    valueCallback: (stream: DataStream<T>) => unknown;
  }): void {
    describe("Reuse", function (): void {
      it("Multiple calls on the same stream", function ({ expect }): void {
        const { stream } = createDataStream(data);

        const first = valueCallback(stream);
        const second = valueCallback(stream);

        expect(
          [...stream],
          "The original stream shouldn’t be used up.",
        ).toHaveLength(data.length);
        expect(
          second,
          "The processed streams should return equal values.",
        ).toEqual(first);
      });
    });
  }

  describe("Iterator", function (): void {
    describe("Convert to an array", function (): void {
      it("Empty", function ({ expect }): void {
        const { stream } = createDataStream([]);
        expect([...stream]).toEqual([]);
      });

      it("With data", function ({ expect }): void {
        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
        expect([...stream]).toEqual([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
      });

      it("Two times with data", function ({ expect }): void {
        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
        expect([...stream]).toEqual([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
        expect([...stream]).toEqual([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
      });
    });

    describe("Iterate (for..of)", function (): void {
      it("Empty", function ({ expect }): void {
        const fofSpy = vi.fn<(pair: [Id, { id: number }]) => void>();
        const { stream } = createDataStream([] as any);
        for (const pair of stream) {
          fofSpy(pair);
        }
        expect(fofSpy).toHaveBeenCalledTimes(0);
      });

      it("With data", function ({ expect }): void {
        const fofSpy = vi.fn<(pair: [Id, { id: number }]) => void>();
        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        for (const pair of stream) {
          fofSpy(pair);
        }

        expect(fofSpy).toHaveBeenCalledTimes(2);

        expect(fofSpy.mock.calls.map((call): any => call[0])).toEqual([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
      });

      it("Two times with data", function ({ expect }): void {
        const fofSpy = vi.fn<(pair: [Id, { id: number }]) => void>();
        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        for (const pair of stream) {
          fofSpy(pair);
        }
        for (const pair of stream) {
          fofSpy(pair);
        }

        expect(fofSpy).toHaveBeenCalledTimes(4);

        expect(fofSpy.mock.calls.map((call): any => call[0])).toEqual([
          [7, { id: 7 }],
          [10, { id: 10 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
      });
    });
  });

  describe("Conversions", function (): void {
    it("Id Array", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const idArray = stream.toIdArray();

      expect(Array.isArray(idArray), "An array should be returned.").toBe(true);
      expect(idArray, "All ids should be included in the array.").toHaveLength(
        4,
      );
      expect(idArray.toSorted()).toEqual([3, 7, 10, 13].toSorted());
    });

    it("Item Array", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const itemArray = stream.toItemArray();

      expect(Array.isArray(itemArray), "An array should be returned.").toBe(
        true,
      );
      expect(
        itemArray,
        "All items should be included in the array.",
      ).toHaveLength(4);
      expect(itemArray.toSorted(itemById)).toEqual(
        [{ id: 3 }, { id: 7 }, { id: 10 }, { id: 13 }].toSorted(itemById),
      );
    });

    it("Entry Array", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const entryArray = stream.toEntryArray();

      expect(Array.isArray(entryArray), "An array should be returned.").toBe(
        true,
      );
      expect(
        entryArray,
        "All items should be included in the array.",
      ).toHaveLength(4);
      expect(entryArray.toSorted(pairById)).toEqual(
        [
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ].toSorted(pairById as any),
      );
    });

    it("Object map", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const map = stream.toObjectMap();

      expect(Object.getPrototypeOf(map), "An object should be returned.").toBe(
        null,
      );
      expect(
        Object.keys(map),
        "All items should be included in the map.",
      ).toHaveLength(4);
      expect(
        Object.values(map),
        "All items should be included in the map.",
      ).toHaveLength(4);
      expect(Object.keys(map).toSorted()).toEqual(
        ["3", "7", "10", "13"].toSorted(),
      );
      expect(Object.values(map).toSorted(itemById)).toEqual(
        [{ id: 3 }, { id: 7 }, { id: 10 }, { id: 13 }].toSorted(itemById),
      );
    });

    it("Map", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const map = stream.toMap();

      expect(map, "A Map instance should be returned.").toBeInstanceOf(Map);
      expect(map, "All items should be included in the map.").toHaveLength(4);
      expect([...map.entries()].toSorted(pairById)).toEqual(
        [
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ].toSorted(pairById as any),
      );
    });

    it("Id Set", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const idSet = stream.toIdSet();

      expect(idSet, "A Set instance should be returned.").toBeInstanceOf(Set);
      expect(idSet, "All ids should be included in the set.").toHaveLength(4);
      expect([...idSet.values()].toSorted()).toEqual([3, 7, 10, 13].toSorted());
    });

    it("Item Set", function ({ expect }): void {
      const { stream } = createDataStream([
        [3, { id: 3 }],
        [7, { id: 7 }],
        [10, { id: 10 }],
        [13, { id: 13 }],
      ]);

      const itemSet = stream.toItemSet();

      expect(itemSet, "A Set instance should be returned.").toBeInstanceOf(Set);
      expect(itemSet, "All items should be included in the set.").toHaveLength(
        4,
      );
      expect([...itemSet.values()].toSorted(itemById)).toEqual(
        [{ id: 3 }, { id: 7 }, { id: 10 }, { id: 13 }].toSorted(itemById),
      );
    });
  });

  describe("Methods", function (): void {
    describe("Cache", function (): void {
      it("Simple test", function ({ expect }): void {
        const { stream } = createDataStream([
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ]);

        const cached = stream.cache();

        expect([...stream]).toEqual([
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ]);
        expect([...cached]).toEqual([
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ]);
      });

      it("Data removal", function ({ expect }): void {
        const { stream, pop } = createDataStream([
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ]);

        const cached = stream.cache();

        pop();
        pop();

        expect([...stream]).toHaveLength(2);
        expect([...cached]).toEqual([
          [3, { id: 3 }],
          [7, { id: 7 }],
          [10, { id: 10 }],
          [13, { id: 13 }],
        ]);
      });

      it("Data update", function ({ expect }): void {
        const { stream, update } = createDataStream([
          [3, { id: 3, value: 3 }],
          [7, { id: 7, value: 7 }],
          [10, { id: 10, value: 10 }],
          [13, { id: 13, value: 13 }],
        ]);

        const cached = stream.cache();

        update(3, { id: 3, value: -3 });
        update(13, { id: 13, value: -13 });

        expect([...stream]).toEqual([
          [3, { id: 3, value: -3 }],
          [7, { id: 7, value: 7 }],
          [10, { id: 10, value: 10 }],
          [13, { id: 13, value: -13 }],
        ]);
        expect([...cached]).toEqual([
          [3, { id: 3, value: 3 }],
          [7, { id: 7, value: 7 }],
          [10, { id: 10, value: 10 }],
          [13, { id: 13, value: 13 }],
        ]);
      });
    });

    describe("Distinct", function (): void {
      it("No items", function ({ expect }): void {
        const distinctStub = vi.fn<(item: { id: number }, id: Id) => number>(
          (): number => {
            throw new Error("This should never be called.");
          },
        );

        const { stream } = createDataStream([]);

        const result = stream.distinct(distinctStub);
        expect(result, "Distinct should return a set.").toBeInstanceOf(Set);
        expect([...result]).toEqual([]);
      });

      it("4 items (2 distinct values)", function ({ expect }): void {
        const distinctStub = vi.fn<
          (item: { id: number; value: number }, id: Id) => number
        >((item: { id: number; value: number }, id: Id): number => {
          if (item.id === 3 && item.value === 10 && id === 3) {
            return 10;
          }
          if (item.id === 7 && item.value === 7 && id === 7) {
            return 7;
          }
          if (item.id === 10 && item.value === 10 && id === 10) {
            return 10;
          }
          if (item.id === 13 && item.value === 10 && id === 13) {
            return 10;
          }
          throw new Error("Invalid callback input.");
        });

        const { stream } = createDataStream([
          [3, { id: 3, value: 10 }],
          [7, { id: 7, value: 7 }],
          [10, { id: 10, value: 10 }],
          [13, { id: 13, value: 10 }],
        ]);

        const result = stream.distinct(distinctStub);
        expect(result, "Distinct should return a set.").toBeInstanceOf(Set);
        expect([...result].toSorted()).toEqual([7, 10].toSorted());
      });

      testValueReuse({
        data: [
          [3, { id: 3, value: 10 }],
          [7, { id: 7, value: 7 }],
          [10, { id: 10, value: 10 }],
          [13, { id: 13, value: 10 }],
        ],
        valueCallback: (stream): any =>
          stream.distinct((item): number => item.value),
      });
    });

    describe("Filter", function (): void {
      it("Simple test", function ({ expect }): void {
        const filterStub = vi.fn<(item: { id: number }, id: Id) => boolean>(
          (item: { id: number }, id: Id): boolean => {
            if (item.id === 7 && id === 7) {
              return true;
            }
            if (item.id === 10 && id === 10) {
              return false;
            }
            throw new Error("Invalid callback input.");
          },
        );

        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        // oxlint-disable-next-line unicorn/no-useless-spread -- This file a false positive on DataStream, not arrays
        expect([...stream.filter(filterStub)]).toEqual([[7, { id: 7 }]]);
      });

      testStreamReuse({
        data: [
          [3, { id: 3, include: false }],
          [4, { id: 4, include: true }],
          [5, { id: 5, include: false }],
          [6, { id: 6, include: true }],
        ],
        updateArgs: [6, { id: 6, include: false }],
        streamCallback: (stream): any =>
          stream.filter((item): boolean => item.include),
      });
    });

    describe("For Each", function (): void {
      it("Simple test", function ({ expect }): void {
        const forEachSpy = vi.fn<(item: { id: number }, id: Id) => boolean>();

        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);
        stream.forEach(forEachSpy);

        expect(forEachSpy.mock.calls).toEqual([
          [{ id: 7 }, 7],
          [{ id: 10 }, 10],
        ]);
      });

      testValueReuse({
        data: [
          [3, { id: 3 }],
          [4, { id: 4 }],
          [5, { id: 5 }],
          [6, { id: 6 }],
        ],
        valueCallback: (stream): any => {
          const forEachSpy = vi.fn<(item: { id: number }, id: Id) => boolean>();
          stream.forEach(forEachSpy);
          return forEachSpy.mock.calls.length;
        },
      });
    });

    describe("Keys (Get Ids)", function (): void {
      it("Simple test", function ({ expect }): void {
        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        expect([...stream.keys()]).toEqual([7, 10]);
      });

      testValueReuse({
        data: [
          [3, { id: 3 }],
          [4, { id: 4 }],
          [5, { id: 5 }],
          [6, { id: 6 }],
        ],
        valueCallback: (stream): any => [...stream.keys()],
      });
    });

    describe("Values (Get Items)", function (): void {
      it("Simple test", function ({ expect }): void {
        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        expect([...stream.values()]).toEqual([{ id: 7 }, { id: 10 }]);
      });

      testValueReuse({
        data: [
          [3, { id: 3, value: 3 }],
          [4, { id: 4, value: 4 }],
          [5, { id: 5, value: 5 }],
          [6, { id: 6, value: 6 }],
        ],
        valueCallback: (stream): any => [...stream.values()],
      });
    });

    describe("Map", function (): void {
      it("Simple test", function ({ expect }): void {
        const mapStub = vi.fn<(item: { id: number }, id: Id) => number>(
          (item: { id: number }, id: Id): number => {
            if (item.id === 7 && id === 7) {
              return 7;
            }
            if (item.id === 10 && id === 10) {
              return 10;
            }
            throw new Error("Invalid callback input.");
          },
        );

        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        // oxlint-disable-next-line unicorn/no-useless-spread -- This file a false positive on DataStream, not arrays
        expect([...stream.map(mapStub)]).toEqual([
          [7, 7],
          [10, 10],
        ]);
      });

      testStreamReuse({
        data: [
          [3, { id: 3, value: 3 }],
          [4, { id: 4, value: 4 }],
          [5, { id: 5, value: 5 }],
          [6, { id: 6, value: 6 }],
        ],
        updateArgs: [5, { id: 5, value: -5 }],
        streamCallback: (stream): any =>
          stream.map((item): number => item.value),
      });
    });

    describe("Max", function (): void {
      it("No items", function ({ expect }): void {
        const maxStub = vi.fn<(item: { id: number }, id: Id) => number>(
          (): number => {
            throw new Error("This should never be called.");
          },
        );

        const { stream } = createDataStream([]);

        expect(stream.max(maxStub)).toBe(null);
      });

      it("2 items", function ({ expect }): void {
        const maxStub = vi.fn<(item: { id: number }, id: Id) => number>(
          (item: { id: number }, id: Id): number => {
            if (item.id === 7 && id === 7) {
              return 7;
            }
            if (item.id === 10 && id === 10) {
              return 10;
            }
            throw new Error("Invalid callback input.");
          },
        );

        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        expect(stream.max(maxStub)).toEqual({ id: 10 });
      });

      testValueReuse({
        data: [
          [3, { id: 3, value: 3 }],
          [4, { id: 4, value: 4 }],
          [5, { id: 5, value: 5 }],
          [6, { id: 6, value: 6 }],
        ],
        valueCallback: (stream): any =>
          stream.max((item): number => item.value),
      });
    });

    describe("Min", function (): void {
      it("No items", function ({ expect }): void {
        const minStub = vi.fn<(item: { id: number }, id: Id) => number>(
          (): number => {
            throw new Error("This should never be called.");
          },
        );

        const { stream } = createDataStream([]);

        expect(stream.min(minStub)).toBe(null);
      });

      it("2 items", function ({ expect }): void {
        const minStub = vi.fn<(item: { id: number }, id: Id) => number>(
          (item: { id: number }, id: Id): number => {
            if (item.id === 7 && id === 7) {
              return 7;
            }
            if (item.id === 10 && id === 10) {
              return 10;
            }
            throw new Error("Invalid callback input.");
          },
        );

        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        expect(stream.min(minStub)).toEqual({ id: 7 });
      });

      testValueReuse({
        data: [
          [3, { id: 3, value: 3 }],
          [4, { id: 4, value: 4 }],
          [5, { id: 5, value: 5 }],
          [6, { id: 6, value: 6 }],
        ],
        valueCallback: (stream): any =>
          stream.min((item): number => item.value),
      });
    });

    describe("Reduce", function (): void {
      it("Simple test", function ({ expect }): void {
        const reduceStub = vi.fn<
          (accumulator: number, item: { id: number }, id: Id) => number
        >((accumulator: number, item: { id: number }, id: Id): number => {
          if (accumulator === 0 && item.id === 7 && id === 7) {
            return 1;
          }
          if (accumulator === 1 && item.id === 10 && id === 10) {
            return 2;
          }
          throw new Error("Invalid callback input.");
        });

        const { stream } = createDataStream([
          [7, { id: 7 }],
          [10, { id: 10 }],
        ]);

        expect(stream.reduce(reduceStub, 0)).toBe(2);
      });

      testValueReuse({
        data: [
          [3, { id: 3, value: 3 }],
          [4, { id: 4, value: 4 }],
          [5, { id: 5, value: 5 }],
          [6, { id: 6, value: 6 }],
        ],
        valueCallback: (stream): any =>
          stream.reduce((acc, item): number => acc + item.value, 0),
      });
    });

    describe("Sort", function (): void {
      it("No items", function ({ expect }): void {
        const sortSpy =
          vi.fn<
            (
              itemA: { id: number },
              itemB: { id: number },
              idA: Id,
              idB: Id,
            ) => number
          >();

        const { stream } = createDataStream([]);

        // oxlint-disable-next-line unicorn/no-array-sort -- This file a false positive on DataStream, not arrays
        expect([...stream.sort(sortSpy)]).toEqual([]);
        expect(
          sortSpy,
          "There are no items, so the callback shouldn‘t be called.",
        ).toHaveBeenCalledTimes(0);
      });

      it("8 sorted items", function ({ expect }): void {
        const { stream } = createDataStream([
          [1, { id: 1 }],
          [2, { id: 2 }],
          [3, { id: 3 }],
          [4, { id: 4 }],
          [5, { id: 5 }],
          [6, { id: 6 }],
          [7, { id: 7 }],
          [8, { id: 8 }],
        ]);

        expect(
          // oxlint-disable-next-line unicorn/no-array-sort -- This file a false positive on DataStream, not arrays
          [...stream.sort((_a, _b, idA, idB): number => +idA - +idB)],
        ).toEqual([
          [1, { id: 1 }],
          [2, { id: 2 }],
          [3, { id: 3 }],
          [4, { id: 4 }],
          [5, { id: 5 }],
          [6, { id: 6 }],
          [7, { id: 7 }],
          [8, { id: 8 }],
        ]);
      });

      it("14 unsorted items", function ({ expect }): void {
        const { stream } = createDataStream([
          [1, { value: Math.PI, id: 1 }],
          [12, { value: 0, id: 12 }],
          [6, { value: 6, id: 6 }],
          [11, { value: 0, id: 11 }],
          [9, { value: Number.MAX_SAFE_INTEGER, id: 9 }],
          [14, { value: Number.MAX_VALUE, id: 14 }],
          [7, { value: 20, id: 7 }],
          [2, { value: 3, id: 2 }],
          [3, { value: 3, id: 3 }],
          [4, { value: -12, id: 4 }],
          [10, { value: Number.MIN_SAFE_INTEGER, id: 10 }],
          [5, { value: 43, id: 5 }],
          [13, { value: Number.MIN_VALUE, id: 13 }],
          [8, { value: 1, id: 8 }],
        ]);

        expect([
          // oxlint-disable-next-line unicorn/no-array-sort -- This file a false positive on DataStream, not arrays
          ...stream.sort(
            (a, b, idA, idB): number => a.value - b.value || +idA - +idB,
          ),
        ]).toEqual([
          [10, { value: Number.MIN_SAFE_INTEGER, id: 10 }],
          [4, { value: -12, id: 4 }],
          [11, { value: 0, id: 11 }],
          [12, { value: 0, id: 12 }],
          [13, { value: Number.MIN_VALUE, id: 13 }],
          [8, { value: 1, id: 8 }],
          [2, { value: 3, id: 2 }],
          [3, { value: 3, id: 3 }],
          [1, { value: Math.PI, id: 1 }],
          [6, { value: 6, id: 6 }],
          [7, { value: 20, id: 7 }],
          [5, { value: 43, id: 5 }],
          [9, { value: Number.MAX_SAFE_INTEGER, id: 9 }],
          [14, { value: Number.MAX_VALUE, id: 14 }],
        ]);
      });

      testStreamReuse({
        data: [
          [3, { id: 3, value: 3 }],
          [4, { id: 4, value: 4 }],
          [5, { id: 5, value: 5 }],
          [6, { id: 6, value: 6 }],
        ],
        updateArgs: [5, { id: 5, value: -5 }],
        streamCallback: (stream): any =>
          // oxlint-disable-next-line unicorn/no-array-sort -- This file a false positive on DataStream, not arrays
          stream.sort((a, b): number => a.value - b.value),
      });
    });
  });

  describe("Combinations", function (): void {
    it("Filter → Map → Reduce", function ({ expect }): void {
      const { stream } = createDataStream([
        [7, { id: 7 }],
        [13, { id: 13 }],
        [10, { id: 10 }],
        [3, { id: 3 }],
      ]);
      const filteredSum = stream
        .filter((_, id): boolean => +id % 2 !== 0)
        .map((item): number => item.id)
        .reduce((acc, val): number => acc + val, 0);

      expect(filteredSum).toBe(23);
    });

    testValueReuse({
      data: [
        [3, { id: 3, value: 3 }],
        [4, { id: 4, value: 4 }],
        [5, { id: 5, value: 5 }],
        [6, { id: 6, value: 6 }],
      ],
      valueCallback: (stream): any =>
        stream
          .filter((item): boolean => item.value > 2)
          .map((item): number => item.value)
          .reduce((acc, val): number => acc + val, 0),
    });
  });
};

describe("Stream API", function (): void {
  describe("Data Stream", function (): void {
    testStreamAPI(
      <Item extends { id: number }>(
        data: readonly [Id, Item][],
      ): CreateDataStreamRet<Item> => {
        const streamData = data.slice();
        return {
          stream: new DataStream(streamData),
          update: (id, item): void => {
            streamData.splice(
              streamData.findIndex((pair): boolean => pair[0] === id),
              1,
              [id, item],
            );
          },
          pop: (): void => {
            streamData.pop();
          },
        };
      },
    );
  });

  describe("Data Set", function (): void {
    testStreamAPI(
      <Item extends { id: number }>(
        data: readonly [Id, Item][],
      ): CreateDataStreamRet<Item> => {
        const ds = new DataSet(data.map((pair): Item => pair[1]));
        return {
          stream: ds.stream(),
          update: (_, item: any): void => {
            ds.updateOnly(item);
          },
          pop: (): void => {
            const id = ds.getIds()[0];
            if (id != null) {
              ds.remove(id);
            }
          },
        };
      },
    );
  });

  describe("Data View", function (): void {
    testStreamAPI(
      <Item extends { id: number }>(
        data: readonly [Id, Item][],
      ): CreateDataStreamRet<Item> => {
        const ids = new Set(data.map(([id]): Id => id));
        const dsData = data.map(([, Item]): Item => Item);

        let id = Number.MIN_SAFE_INTEGER + 500;
        for (let i = 0; i < 6; ++i) {
          while (ids.has(++id)) {
            // Find the next free id.
          }

          dsData.push({
            id,
            dataSetOnly: "This should never appear in the data view.",
          } as any);
        }

        const ds = new DataSet(dsData);
        const dv = new DataView(ds, {
          filter: (item): boolean => !(item as any).dataSetOnly,
        });

        return {
          stream: dv.stream(),
          update: (_, item: any): void => {
            ds.updateOnly(item);
          },
          pop: (): void => {
            const id = dv.getIds()[0];
            if (id != null) {
              ds.remove(id);
            }
          },
        };
      },
    );
  });

  describe("Chained Data View", function (): void {
    testStreamAPI(
      <Item extends { id: number }>(
        data: readonly [Id, Item][],
      ): CreateDataStreamRet<Item> => {
        const ids = new Set(data.map(([id]): Id => id));
        const dsData = data.map(([, Item]): Item => Item);

        let id = Number.MIN_SAFE_INTEGER + 500;
        for (let i = 0; i < 6; ++i) {
          while (ids.has(++id)) {
            // Find the next free id.
          }

          dsData.push({
            id,
            dataSetOnly: "This should never appear in any data view.",
          } as any);
        }
        for (let i = 0; i < 6; ++i) {
          while (ids.has(++id)) {
            // Find the next free id.
          }

          dsData.unshift({
            id,
            dataView1Only: "This should never appear in the data view.",
          } as any);
        }

        const ds = new DataSet(dsData);
        const dv1 = new DataView(ds, {
          filter: (item): boolean => !(item as any).dataSetOnly,
        });
        const dv2 = new DataView(dv1, {
          filter: (item): boolean => !(item as any).dataView1Only,
        });

        return {
          stream: dv2.stream(),
          update: (_, item: any): void => {
            ds.updateOnly(item);
          },
          pop: (): void => {
            const id = dv2.getIds()[0];
            if (id != null) {
              ds.remove(id);
            }
          },
        };
      },
    );
  });
});
