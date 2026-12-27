import { describe, it } from "vitest";

import { DataSet, DataView } from "../src/index.ts";

interface Item {
  id: number;
}

describe("Data view dispose", function (): void {
  it("Disposed data view is unsubscribed and throws", function ({
    expect,
  }): void {
    const ds = new DataSet<Item>([{ id: 1 }, { id: 2 }]);
    const dv = new DataView(ds);

    expect(ds.getIds().toSorted()).toEqual([1, 2].toSorted());

    ds.add({ id: 3 });
    expect(ds.getIds().toSorted()).toEqual([1, 2, 3].toSorted());

    dv.dispose();
    expect((): void => {
      dv.getIds();
    }, "Disposed data view should always throw.").toThrow();
  });
});
