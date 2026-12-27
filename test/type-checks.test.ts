import { describe, it } from "vitest";

import {
  DataSet,
  DataView,
  isDataSetLike,
  isDataViewLike,
} from "../src/entry-esnext.ts";

function createFakeDataSet(idProp: string): any {
  const v = {
    add: (): void => {},
    clear: (): void => {},
    distinct: (): void => {},
    forEach: (): void => {},
    get: (): void => {},
    getDataSet: (): any => v,
    getIds: (): void => {},
    idProp,
    length: 7,
    map: (): void => {},
    max: (): void => {},
    min: (): void => {},
    off: (): void => {},
    on: (): void => {},
    remove: (): void => {},
    setOptions: (): void => {},
    stream: (): void => {},
    update: (): void => {},
    updateOnly: (): void => {},
  };
  return v;
}
function createFakeDataView(idProp: string): any {
  const v = {
    forEach: (): void => {},
    get: (): void => {},
    getDataSet: (): any => createFakeDataSet(idProp),
    getIds: (): void => {},
    idProp,
    length: 3,
    map: (): void => {},
    off: (): void => {},
    on: (): void => {},
    stream: (): void => {},
  };
  return v;
}

describe("Type checks", function (): void {
  it("isDataViewLike", function ({ expect }): void {
    expect(isDataViewLike("id", undefined)).toBe(false);
    expect(isDataViewLike("id", null)).toBe(false);
    expect(isDataViewLike("id", {})).toBe(false);
    expect(isDataViewLike("id", [])).toBe(false);

    expect(isDataViewLike("id", new DataSet())).toBe(true);
    expect(isDataViewLike("ds", new DataSet())).toBe(false);
    expect(isDataViewLike("ds", new DataSet({ fieldId: "ds" }))).toBe(true);

    expect(isDataViewLike("id", new DataView(new DataSet()))).toBe(true);
    expect(isDataViewLike("dv", new DataView(new DataSet()))).toBe(false);
    expect(
      isDataViewLike("dv", new DataView(new DataSet({ fieldId: "dv" }))),
    ).toBe(true);

    expect(isDataViewLike("id", createFakeDataSet("fds"))).toBe(false);
    expect(isDataViewLike("fds", createFakeDataSet("fds"))).toBe(true);

    expect(isDataViewLike("id", createFakeDataView("fdv"))).toBe(false);
    expect(isDataViewLike("fdv", createFakeDataView("fdv"))).toBe(true);
  });

  it("isDataSetLike", function ({ expect }): void {
    expect(isDataSetLike("id", undefined)).toBe(false);
    expect(isDataSetLike("id", null)).toBe(false);
    expect(isDataSetLike("id", {})).toBe(false);
    expect(isDataSetLike("id", [])).toBe(false);

    expect(isDataSetLike("id", new DataSet())).toBe(true);
    expect(isDataSetLike("ds", new DataSet())).toBe(false);
    expect(isDataSetLike("ds", new DataSet({ fieldId: "ds" }))).toBe(true);

    expect(isDataSetLike("id", new DataView(new DataSet()))).toBe(false);
    expect(isDataSetLike("dv", new DataView(new DataSet()))).toBe(false);
    expect(
      isDataSetLike("dv", new DataView(new DataSet({ fieldId: "dv" }))),
    ).toBe(false);

    expect(isDataSetLike("id", createFakeDataSet("fds"))).toBe(false);
    expect(isDataSetLike("fds", createFakeDataSet("fds"))).toBe(true);

    expect(isDataSetLike("id", createFakeDataView("fdv"))).toBe(false);
    expect(isDataSetLike("fdv", createFakeDataView("fdv"))).toBe(false);
  });
});
