import { describe, it } from "vitest";

import { DataSet } from "../src/index.ts";

const now = new Date();

describe("DataSet", function () {
  it("should work", function ({ expect }) {
    // TODO: improve DataSet tests, split up in one test per function

    let data = new DataSet();

    // add single items with different date types
    data.add({ id: 1, content: "Item 1", start: new Date(now.valueOf()) });
    data.add({ id: 2, content: "Item 2", start: now.toISOString() });
    data.add([
      { id: 3, content: "Item 3", start: now },
      { id: 4, content: "Item 4", start: "/Date(" + now.valueOf() + ")/" },
    ]);

    const items = data.get();
    expect(data.length).toBe(4);
    expect(items.length).toBe(4);
    items.forEach(function (item, i) {
      switch (i) {
        case 0:
        case 2:
          expect(item.start instanceof Date).toBe(true);
          break;
        case 1:
        case 3:
          expect(typeof item.start === "string").toBe(true);
          break;
      }
    });

    // get filtered fields only
    const sort = function (a, b) {
      return a.id - b.id;
    };

    expect(
      data
        .get({
          fields: ["id", "content"],
        })
        .toSorted(sort),
    ).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
      { id: 3, content: "Item 3" },
      { id: 4, content: "Item 4" },
    ]);

    // convert dates
    expect(
      data
        .get({
          fields: ["id", "start"],
        })
        .toSorted(sort),
    ).toEqual([
      { id: 1, start: now },
      { id: 2, start: now.toISOString() },
      { id: 3, start: now },
      { id: 4, start: `/Date(${now.valueOf()})/` },
    ]);

    // get a single item
    expect(
      data.get(1, {
        fields: ["id", "start"],
      }),
    ).toEqual({
      id: 1,
      start: now,
    });

    // remove an item
    data.remove(2);
    expect(
      data
        .get({
          fields: ["id"],
        })
        .toSorted(sort),
    ).toEqual([{ id: 1 }, { id: 3 }, { id: 4 }]);
    expect(data.length).toBe(3);

    // add an item
    data.add({ id: 5, content: "Item 5", start: now.valueOf() });
    expect(
      data
        .get({
          fields: ["id"],
        })
        .toSorted(sort),
    ).toEqual([{ id: 1 }, { id: 3 }, { id: 4 }, { id: 5 }]);
    expect(data.length).toBe(4);

    // update an item
    data.update({ id: 5, content: "changed!" }); // update item (extend existing fields)
    expect(data.length).toBe(4);
    data.remove(3); // remove existing item
    expect(data.length).toBe(3);
    data.add({ id: 3, other: "bla" }); // add new item
    expect(data.length).toBe(4);
    data.update({ id: 6, content: "created!", start: now.valueOf() }); // this item is not yet existing, create it
    expect(data.length).toBe(5);
    expect(data.get().toSorted(sort)).toEqual([
      { id: 1, content: "Item 1", start: now },
      { id: 3, other: "bla" },
      { id: 4, content: "Item 4", start: `/Date(${now.valueOf()})/` },
      { id: 5, content: "changed!", start: +now },
      { id: 6, content: "created!", start: +now },
    ]);
    expect(data.length).toBe(5);

    data.clear();
    expect(data.length).toBe(0);

    expect(data.get().length).toBe(0);

    // test filtering and sorting
    data = new DataSet();
    data.add([
      { id: 1, age: 30, group: 2 },
      { id: 2, age: 25, group: 4 },
      { id: 3, age: 17, group: 2 },
      { id: 4, age: 27, group: 3 },
    ]);

    expect(data.get({ order: "age" })).toEqual([
      { id: 3, age: 17, group: 2 },
      { id: 2, age: 25, group: 4 },
      { id: 4, age: 27, group: 3 },
      { id: 1, age: 30, group: 2 },
    ]);
    expect(data.getIds({ order: "age" })).toEqual([3, 2, 4, 1]);

    expect(data.get({ order: "age", fields: ["id"] })).toEqual([
      { id: 3 },
      { id: 2 },
      { id: 4 },
      { id: 1 },
    ]);

    expect(
      data.get({
        order: "age",
        filter: function (item) {
          return item.group == 2;
        },
        fields: ["id"],
      }),
    ).toEqual([{ id: 3 }, { id: 1 }]);
    expect(
      data.getIds({
        order: "age",
        filter: function (item) {
          return item.group == 2;
        },
      }),
    ).toEqual([3, 1]);

    data.clear();

    // test if the setting of the showInternalIds works locally for a single get request
    data.add({ content: "Item 1" });
    data.add({ content: "Item 2" });

    expect(data.get()[0].id).not.toBeUndefined();

    // create a dataset with initial data
    data = new DataSet([
      { id: 1, content: "Item 1", start: new Date(now.valueOf()) },
      { id: 2, content: "Item 2", start: now.toISOString() },
    ]);
    expect(data.getIds()).toEqual([1, 2]);

    // create a dataset with initial data and options
    data = new DataSet(
      [
        { _id: 1, content: "Item 1", start: new Date(now.valueOf()) },
        { _id: 2, content: "Item 2", start: now.toISOString() },
      ],
      { fieldId: "_id" },
    );
    expect(data.getIds()).toEqual([1, 2]);
  });

  it("constructor should prevent duplicate ids", function ({ expect }) {
    expect(
      () => DataSet([{ id: "duplicate" }, { id: "duplicate" }]),
      "duplicate id throws error",
    ).toThrow(Error);
  });

  it("add should prevent duplicate ids", function ({ expect }) {
    const dataset = new DataSet([{ id: "duplicate" }]);
    expect(function () {
      dataset.add({ id: "duplicate" });
    }, "duplicate id throws error").toThrow(Error);
  });

  it("add should not partially apply an array with duplicate ids", function ({
    expect,
  }) {
    const dataset = new DataSet([{ id: 1 }]);
    const added = [];
    dataset.on("add", function (event, properties) {
      added.push(properties.items);
    });

    expect(function () {
      dataset.add([{ id: 2 }, { id: 3 }, { id: 2 }]);
    }).toThrow(Error);
    expect(dataset.getIds()).toEqual([1]);
    expect(dataset.length).toBe(1);
    expect(added).toEqual([]);
  });

  it("should queue and flush changes", function ({ expect }) {
    const options = { queue: true };
    const dataset = new DataSet(
      [
        { id: 1, content: "Item 1" },
        { id: 2, content: "Item 2" },
      ],
      options,
    );

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
    ]);

    dataset.add({ id: 3, content: "Item 3" });
    dataset.update({ id: 1, content: "Item 1 (updated)" });
    dataset.remove(2);

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
    ]);

    dataset.flush();

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1 (updated)" },
      { id: 3, content: "Item 3" },
    ]);
  });

  it("should queue and flush changes after a timeout", async function ({
    expect,
  }) {
    const options = { queue: { delay: 100 } };
    const dataset = new DataSet(
      [
        { id: 1, content: "Item 1" },
        { id: 2, content: "Item 2" },
      ],
      options,
    );

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
    ]);

    dataset.add({ id: 3, content: "Item 3" });
    dataset.update({ id: 1, content: "Item 1 (updated)" });
    dataset.remove(2);

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
    ]);

    await new Promise((resolve) => setTimeout(resolve, 200));

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1 (updated)" },
      { id: 3, content: "Item 3" },
    ]);
  });

  it("should remove a queue from the dataset", function ({ expect }) {
    const options = { queue: true };
    const dataset = new DataSet(
      [
        { id: 1, content: "Item 1" },
        { id: 2, content: "Item 2" },
      ],
      options,
    );

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
    ]);

    dataset.add({ id: 3, content: "Item 3" });
    dataset.update({ id: 1, content: "Item 1 (updated)" });
    dataset.remove(2);

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1" },
      { id: 2, content: "Item 2" },
    ]);

    dataset.setOptions({ queue: false }); // remove queue, should flush changes

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1 (updated)" },
      { id: 3, content: "Item 3" },
    ]);

    dataset.add({ id: 4, content: "Item 4" });

    expect(dataset.get()).toEqual([
      { id: 1, content: "Item 1 (updated)" },
      { id: 3, content: "Item 3" },
      { id: 4, content: "Item 4" },
    ]);
  });

  describe("add", function () {
    it("adds nothing for an empty array", function ({ expect }) {
      const dataset = new DataSet([]);
      const dataItems = [];
      expect(dataset.add(dataItems).length).toBe(0);
    });

    it("adds items of an array", function ({ expect }) {
      const dataset = new DataSet([]);
      const dataItems = [
        { _id: 1, content: "Item 1", start: new Date(now.valueOf()) },
        { _id: 2, content: "Item 2", start: new Date(now.valueOf()) },
      ];
      expect(dataset.add(dataItems).length).toBe(2);
    });

    it("adds a single object", function ({ expect }) {
      const dataset = new DataSet([]);
      const dataItem = {
        _id: 1,
        content: "Item 1",
        start: new Date(now.valueOf()),
      };
      expect(dataset.add(dataItem).length).toBe(1);
    });

    it("throws an error when passed bad datatypes", function ({ expect }) {
      const dataset = new DataSet([]);
      expect(function () {
        dataset.add(null);
      }, "null type throws error").toThrow(Error);
      expect(function () {
        dataset.add(undefined);
      }, "undefined type throws error").toThrow(Error);
    });

    it("throws an error when passed a duplicate id", function ({ expect }) {
      const dataset = new DataSet([{ id: 1 }, { id: 2 }]);
      expect(() => {
        (dataset.add([{ id: 3 }, { id: 1 }, { id: 4 }, { id: 5 }]),
          Error,
          "duplicate ids throws error.");
      }).toThrow();
      expect(dataset.getIds()).toStrictEqual([1, 2]);
    });
  });

  describe("setOptions", function () {
    it("does not update queue when passed an undefined queue", function ({
      expect,
    }) {
      const dataset = new DataSet([], { queue: true });

      expect(dataset.length).toBe(0);
      dataset.add({ id: 1 });
      expect(dataset.length).toBe(0);

      dataset.setOptions({ queue: undefined });

      expect(dataset.length).toBe(0);
      dataset.add({ id: 2 });
      expect(dataset.length).toBe(0);

      dataset.flush();

      expect(dataset.length).toBe(2);
      dataset.add({ id: 3 });
      expect(dataset.length).toBe(2);
    });

    it("destroys the queue when queue set to false", function ({ expect }) {
      const dataset = new DataSet([], { queue: true });

      expect(dataset.length).toBe(0);
      dataset.add({ id: 1 });
      expect(dataset.length).toBe(0);

      dataset.setOptions({ queue: false });

      expect(dataset.length).toBe(1);
      dataset.add({ id: 2 });
      expect(dataset.length).toBe(2);
    });

    it("udpates queue options", function ({ expect }) {
      const dataset = new DataSet([], { queue: true });

      expect(dataset.length).toBe(0);
      dataset.add({ id: 1 });
      expect(dataset.length).toBe(0);

      dataset.setOptions({ queue: { max: 5 } });

      expect(dataset.length).toBe(0);
      dataset.add({ id: 2 });
      dataset.add({ id: 3 });
      dataset.add({ id: 4 });
      dataset.add({ id: 5 });
      expect(dataset.length).toBe(0);
      dataset.add({ id: 6 });
      expect(dataset.length).toBe(6);
    });

    it("creates new queue given if none is set", function ({ expect }) {
      const dataset = new DataSet([]);

      expect(dataset.length).toBe(0);
      dataset.add({ id: 1 });
      expect(dataset.length).toBe(1);

      dataset.setOptions({ queue: { max: 5 } });

      expect(dataset.length).toBe(1);
      dataset.add({ id: 2 });
      dataset.add({ id: 3 });
      dataset.add({ id: 4 });
      dataset.add({ id: 5 });
      dataset.add({ id: 6 });
      expect(dataset.length).toBe(1);
      dataset.add({ id: 7 });
      expect(dataset.length).toBe(7);
    });
  });

  describe("on / off", function () {
    let count = 0;
    function inc() {
      count++;
    }

    it("fires for put", function ({ expect }) {
      const dataset = new DataSet([]);
      count = 0;
      // on
      dataset.on("add", inc);
      dataset.add({
        _id: 1,
        content: "Item 1",
        start: new Date(now.valueOf()),
      });
      expect(count).toBe(1);
      // off
      dataset.off("add", inc);
      dataset.add({
        _id: 2,
        content: "Item 2",
        start: new Date(now.valueOf()),
      });
      expect(count).toBe(1);
    });

    it("fires for remove", function ({ expect }) {
      const dataset = new DataSet([]);
      count = 0;
      // on
      dataset.on("remove", inc);
      let id = dataset.add({
        _id: 1,
        content: "Item 1",
        start: new Date(now.valueOf()),
      });
      dataset.remove(id);
      expect(count).toBe(1);
      // off
      dataset.off("remove", inc);
      id = dataset.add({
        _id: 1,
        content: "Item 1",
        start: new Date(now.valueOf()),
      });
      dataset.remove(id);
      expect(count).toBe(1);
    });

    it("fires for update", function ({ expect }) {
      const dataset = new DataSet([]);
      count = 0;
      // on
      dataset.on("update", inc);
      let id = dataset.add({
        _id: 1,
        content: "Item 1",
        start: new Date(now.valueOf()),
      });
      dataset.update({ id: id[0], content: "beep boop" });
      expect(count).toBe(1);
      // off
      dataset.off("update", inc);
      id = dataset.add({
        _id: 1,
        content: "Item 1",
        start: new Date(now.valueOf()),
      });
      dataset.update({ id: id[0], content: "beep boop" });
      expect(count).toBe(1);
    });
  });

  describe("min", function () {
    it("finds the minimum value", function ({ expect }) {
      const dataset = new DataSet([{ id: 1 }, { id: 2 }, { id: 3 }]);
      const minValue = dataset.min("id");
      expect(minValue).toEqual({ id: 1 });
    });

    it("returns null for empty dataset", function ({ expect }) {
      const dataset = new DataSet([]);
      const minValue = dataset.min("id");
      expect(minValue).toBe(null);
    });

    it("handles undefined values", function ({ expect }) {
      const dataset = new DataSet([
        { id: undefined },
        { id: 1 },
        { id: 2 },
        { id: 3 },
      ]);
      const minValue = dataset.min("id");
      expect(minValue).toEqual({ id: 1 });
    });

    it("handles big values", function ({ expect }) {
      const dataset = new DataSet([
        { id: 1000000000000001 },
        { id: 1000000000000002 },
        { id: 1000000000000003 },
      ]);
      const minValue = dataset.min("id");
      expect(minValue).toEqual({ id: 1000000000000001 });
    });
  });

  describe("max", function () {
    it("finds the maximum value", function ({ expect }) {
      const dataset = new DataSet([{ id: 1 }, { id: 2 }, { id: 3 }]);
      const maxValue = dataset.max("id");
      expect(maxValue).toEqual({ id: 3 });
    });

    it("returns null for empty dataset", function ({ expect }) {
      const dataset = new DataSet([]);
      const maxValue = dataset.max("id");
      expect(maxValue).toBe(null);
    });

    it("handles undefined values", function ({ expect }) {
      const dataset = new DataSet([
        { id: undefined },
        { id: 1 },
        { id: 2 },
        { id: 3 },
      ]);
      const maxValue = dataset.max("id");
      expect(maxValue).toEqual({ id: 3 });
    });
  });

  describe("distinct", function () {
    it("finds distinct values", function ({ expect }) {
      const dataset = new DataSet([{ val: 1 }, { val: 2 }, { val: 3 }]);
      const distinctValues = dataset.distinct("val");
      expect(distinctValues).toEqual([1, 2, 3]);
    });

    it("returns empty list for empty dataset", function ({ expect }) {
      const dataset = new DataSet([]);
      const distinctValues = dataset.distinct("val");
      expect(distinctValues).toEqual([]);
    });

    it("handles undefined values", function ({ expect }) {
      const dataset = new DataSet([
        { val: undefined },
        { val: 1 },
        { val: 2 },
        { val: 3 },
      ]);
      const distinctValues = dataset.distinct("val");
      expect(distinctValues).toEqual([1, 2, 3]);
    });

    it("handles duplicate values", function ({ expect }) {
      const dataset = new DataSet([
        { val: 1 },
        { val: 1 },
        { val: 2 },
        { val: 3 },
      ]);
      const distinctValues = dataset.distinct("val");
      expect(distinctValues).toEqual([1, 2, 3]);
    });

    it("does not conflate values of different types", function ({ expect }) {
      const dataset = new DataSet([
        { val: 1 },
        { val: "1" },
        { val: 0 },
        { val: false },
        { val: null },
      ]);
      expect(dataset.distinct("val")).toEqual([1, "1", 0, false, null]);
    });

    it("returns NaN only once", function ({ expect }) {
      const dataset = new DataSet([{ val: NaN }, { val: NaN }, { val: 1 }]);
      expect(dataset.distinct("val")).toEqual([NaN, 1]);
    });
  });

  describe("getDataSet", function () {
    it("returns this", function ({ expect }) {
      const dataset = new DataSet([{ val: 1 }, { val: 2 }, { val: 3 }]);
      expect(dataset).toBe(dataset.getDataSet());
    });
  });
});
