import { describe, it } from "vitest";

import { DataSet, DataView } from "../src/index.ts";
// TODO: test the source code immediately, but this is ES6

// TODO: improve DataView tests, split up in one test per function
describe("DataView", function () {
  it("should work", function ({ expect }) {
    const groups = new DataSet();

    // add items with different groups
    groups.add([
      { id: 1, content: "Item 1", group: 1 },
      { id: 2, content: "Item 2", group: 2 },
      { id: 3, content: "Item 3", group: 2 },
      { id: 4, content: "Item 4", group: 1 },
      { id: 5, content: "Item 5", group: 3 },
    ]);

    const group2 = new DataView(groups, {
      filter: function (item) {
        return item.group == 2;
      },
    });

    //test forEach
    group2.forEach((item, id) => {
      expect(item).not.toBe(null);
      expect(item).not.toBe(undefined);
      expect(id).not.toBe(null);
      expect(id).not.toBe(undefined);
    });

    // test getting the filtered data
    expect(group2.get()).toEqual([
      { id: 2, content: "Item 2", group: 2 },
      { id: 3, content: "Item 3", group: 2 },
    ]);
    expect(group2.length).toBe(2);

    // test filtering the view contents
    expect(
      group2.get({
        filter: function (item) {
          return item.id > 2;
        },
      }),
    ).toEqual([{ id: 3, content: "Item 3", group: 2 }]);

    // test event subscription
    let groupsTriggerCount = 0;
    groups.on("*", function () {
      groupsTriggerCount++;
    });
    let group2TriggerCount = 0;
    group2.on("*", function () {
      group2TriggerCount++;
    });

    groups.update({ id: 2, content: "Item 2 (changed)" });
    expect(groupsTriggerCount).toBe(1);
    expect(group2TriggerCount).toBe(1);
    expect(group2.length).toBe(2);

    groups.update({ id: 5, content: "Item 5 (changed)" });
    expect(groupsTriggerCount).toBe(2);
    expect(group2TriggerCount).toBe(1);
    expect(group2.length).toBe(2);

    // detach the view from groups
    group2.setData(null);
    expect(groupsTriggerCount).toBe(2);
    expect(group2TriggerCount).toBe(2);
    expect(group2.length).toBe(0);

    groups.update({ id: 2, content: "Item 2 (changed again)" });
    expect(groupsTriggerCount).toBe(3);
    expect(group2TriggerCount).toBe(2);

    // test updating of .length property
    group2.setData(groups);
    expect(group2.length).toBe(2);

    // add a new item
    groups.add({ id: 6, content: "Item 6", group: 2 });
    expect(group2.length).toBe(3);

    // change an items group to 2
    groups.update({ id: 4, group: 2 });
    expect(group2.length).toBe(4);

    // change an items group to 1
    groups.update({ id: 4, group: 1 });
    expect(group2.length).toBe(3);

    // remove an item
    groups.remove(2);
    expect(group2.length).toBe(2);

    // remove all items
    groups.clear();
    expect(group2.length).toBe(0);
  });

  it("should refresh a DataView with filter", function ({ expect }) {
    const data = new DataSet([
      { id: 1, value: 2 },
      { id: 2, value: 4 },
      { id: 3, value: 7 },
    ]);

    let threshold = 5;

    // create a view. The view has a filter with a dynamic property `threshold`
    const view = new DataView(data, {
      filter: function (item) {
        return item.value < threshold;
      },
    });

    let added, updated, removed;
    view.on("add", function (event, props) {
      added = added.concat(props.items);
    });
    view.on("update", function (event, props) {
      updated = updated.concat(props.items);
    });
    view.on("remove", function (event, props) {
      removed = removed.concat(props.items);
    });

    expect(view.get()).toEqual([
      { id: 1, value: 2 },
      { id: 2, value: 4 },
    ]);

    // change the threshold to 3
    added = [];
    updated = [];
    removed = [];
    threshold = 3;
    view.refresh();
    expect(view.get()).toEqual([{ id: 1, value: 2 }]);
    expect(added).toEqual([]);
    expect(updated).toEqual([]);
    expect(removed).toEqual([2]);

    // change threshold to 8
    added = [];
    updated = [];
    removed = [];
    threshold = 8;
    view.refresh();
    expect(view.get()).toEqual([
      { id: 1, value: 2 },
      { id: 2, value: 4 },
      { id: 3, value: 7 },
    ]);
    expect(added).toEqual([2, 3]);
    expect(updated).toEqual([]);
    expect(removed).toEqual([]);
  });

  for (const [removedId, keptId] of [
    [1, "1"],
    ["1", 1],
  ]) {
    it(`should distinguish IDs ${JSON.stringify(removedId)} and ${JSON.stringify(keptId)} when refreshing`, function ({
      expect,
    }) {
      const data = new DataSet([{ id: removedId }, { id: keptId }]);
      let includeAll = true;
      const view = new DataView(data, {
        filter: (item) => includeAll || item.id === keptId,
      });
      const removed = [];
      const added = [];
      view.on("remove", (_event, props) => removed.push(...props.items));
      view.on("add", (_event, props) => added.push(...props.items));

      includeAll = false;
      view.refresh();
      expect(view.getIds()).toEqual([keptId]);
      expect(view.length).toBe(1);
      expect(removed).toEqual([removedId]);

      includeAll = true;
      view.refresh();
      expect(view.length).toBe(2);
      expect(added).toEqual([removedId]);
    });
  }

  it("should pass data of changed items when updating a DataSet", function ({
    expect,
  }) {
    const data = new DataSet([
      { id: 1, title: "Item 1", group: 1 },
      { id: 2, title: "Item 2", group: 2 },
      { id: 3, title: "Item 3", group: 2 },
    ]);
    const view = new DataView(data, {
      filter: function (item) {
        return item.group === 2;
      },
    });

    const dataUpdates = [];
    const viewUpdates = [];

    data.on("update", function (event, properties) {
      dataUpdates.push([event, properties]);
    });

    view.on("update", function (event, properties) {
      viewUpdates.push([event, properties]);
    });

    // make a change not affecting the DataView
    data.update({ id: 1, title: "Item 1 (changed)" });
    expect(dataUpdates).toEqual([
      [
        "update",
        {
          items: [1],
          data: [{ id: 1, title: "Item 1 (changed)" }],
          oldData: [{ group: 1, id: 1, title: "Item 1" }],
        },
      ],
    ]);
    expect(viewUpdates).toEqual([]);

    // make a change affecting the DataView
    data.update({ id: 2, title: "Item 2 (changed)" });
    expect(dataUpdates).toEqual([
      [
        "update",
        {
          items: [1],
          data: [{ id: 1, title: "Item 1 (changed)" }],
          oldData: [{ group: 1, id: 1, title: "Item 1" }],
        },
      ],
      [
        "update",
        {
          items: [2],
          data: [{ id: 2, title: "Item 2 (changed)" }],
          oldData: [{ group: 2, id: 2, title: "Item 2" }],
        },
      ],
    ]);
    expect(viewUpdates).toEqual([
      [
        "update",
        {
          items: [2],
          data: [{ id: 2, title: "Item 2 (changed)" }],
          oldData: [{ group: 2, id: 2, title: "Item 2" }],
        },
      ],
    ]);
  });
});
