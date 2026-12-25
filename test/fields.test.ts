import { expect } from "chai";
import { spy } from "sinon";

import { DataSet, DataView } from "../src/index.ts";

describe("Field selection", function (): void {
  const ds = new DataSet([
    { id: 1, v: 3, group: "a" },
    { id: 2, v: 1, group: "a" },
    { id: 3, v: 2, group: "b" },
  ]);

  describe("get", function (): void {
    const fields = { v: "value" };

    it("filters and sorts original items before renaming fields", function (): void {
      expect(
        ds.get({ fields, filter: (item) => item.group === "a", order: "v" }),
      ).to.deep.equal([{ value: 1 }, { value: 3 }]);
      expect(ds.get(1)).to.deep.equal({ id: 1, v: 3, group: "a" });
    });

    it("renames fields for a single id and keeps missing fields", function (): void {
      expect(
        ds.get(1, { fields: { v: "value", missing: "other" } }),
      ).to.deep.equal({
        value: 3,
        other: undefined,
      });
      expect(ds.get(1, { fields: ["missing"] })).to.deep.equal({
        missing: undefined,
      });
      expect(ds.get(99, { fields })).to.be.null;
    });

    it("renames fields for requested ids in order, skipping missing ids", function (): void {
      expect(ds.get([2, 99, 1], { fields })).to.deep.equal([
        { value: 1 },
        { value: 3 },
      ]);
    });

    it("keys object results by the original ids when omitted", function (): void {
      const options = { fields: ["v"], returnType: "Object" as const };
      expect(ds.get(options)).to.deep.equal({
        1: { v: 3 },
        2: { v: 1 },
        3: { v: 2 },
      });
      expect(ds.get([2, 99, 1], options)).to.deep.equal({
        1: { v: 3 },
        2: { v: 1 },
      });
      expect(ds.get(1, options)).to.deep.equal({ 1: { v: 3 } });
    });

    it("keeps the original keys even when another field becomes id", function (): void {
      const options = {
        fields: { id: "key", v: "id" },
        returnType: "Object" as const,
      };
      expect(ds.get(options)).to.deep.equal({
        1: { key: 1, id: 3 },
        2: { key: 2, id: 1 },
        3: { key: 3, id: 2 },
      });
      expect(ds.get([2, 3], options)).to.deep.equal({
        2: { key: 2, id: 1 },
        3: { key: 3, id: 2 },
      });
      expect(ds.get(2, options)).to.deep.equal({ 2: { key: 2, id: 1 } });
    });

    it("returns zero or one entry for a single id in object mode", function (): void {
      expect(ds.get(1, { returnType: "Object" })).to.deep.equal({
        1: ds.get(1),
      });
      expect(ds.get(99, { fields, returnType: "Object" })).to.deep.equal({});
      expect(
        ds.get(1, { fields, returnType: "Object", filter: () => false }),
      ).to.deep.equal({});
    });
  });

  for (const { fields, first, second, third } of [
    { fields: ["v"], first: { v: 3 }, second: { v: 1 }, third: { v: 2 } },
    {
      fields: { v: "value" },
      first: { value: 3 },
      second: { value: 1 },
      third: { value: 2 },
    },
  ]) {
    describe(JSON.stringify(fields), function (): void {
      it("map passes selected fields to the callback", function (): void {
        expect(ds.map((item) => item, { fields })).to.deep.equal([
          first,
          second,
          third,
        ]);
      });

      it("map filters originals and orders mapped results", function (): void {
        expect(
          ds.map((item, id) => ({ item, rank: -Number(id) }), {
            fields,
            filter: (item) => item.group === "a",
            order: "rank",
          }),
        ).to.deep.equal([
          { item: second, rank: -2 },
          { item: first, rank: -1 },
        ]);
      });

      it("forEach passes selected fields and original ids", function (): void {
        const callback = spy();
        ds.forEach(callback, { fields });
        expect(callback.args).to.deep.equal([
          [first, 1],
          [second, 2],
          [third, 3],
        ]);
      });

      it("forEach filters and orders originals before selecting fields", function (): void {
        const callback = spy();
        ds.forEach(callback, {
          fields,
          filter: (item) => item.group === "a",
          order: (a, b) => b.id - a.id,
        });
        expect(callback.args).to.deep.equal([
          [second, 2],
          [first, 1],
        ]);
      });
    });
  }

  it("uses a custom fieldId for object keys and callback ids", function (): void {
    const data = new DataSet(
      [
        { key: "a", v: 3 },
        { key: "b", v: 1 },
      ],
      { fieldId: "key" },
    );
    const fields = { key: "name", v: "value" };
    expect(data.get({ fields, returnType: "Object" })).to.deep.equal({
      a: { name: "a", value: 3 },
      b: { name: "b", value: 1 },
    });
    expect(data.map((item, id) => [item, id], { fields: ["v"] })).to.deep.equal(
      [
        [{ v: 3 }, "a"],
        [{ v: 1 }, "b"],
      ],
    );
    const callback = spy();
    data.forEach(callback, { fields, order: "v" });
    expect(callback.args).to.deep.equal([
      [{ name: "b", value: 1 }, "b"],
      [{ name: "a", value: 3 }, "a"],
    ]);
  });

  describe("DataView", function (): void {
    const view = new DataView(ds, {
      filter: (item) => item.group === "a",
      fields: { v: "value" },
    });

    it("applies default fields after combining filters", function (): void {
      expect(view.get({ returnType: "Object" })).to.deep.equal({
        1: { value: 3 },
        2: { value: 1 },
      });
      expect(
        view.map((item) => item, { filter: (item) => item.v > 1 }),
      ).to.deep.equal([{ value: 3 }]);
      const callback = spy();
      view.forEach(callback, { order: "v" });
      expect(callback.args).to.deep.equal([
        [{ value: 1 }, 2],
        [{ value: 3 }, 1],
      ]);
    });

    it("forwards per-call fields through chained views", function (): void {
      const nested = new DataView(view);
      expect(
        nested.get(1, { fields: ["v"], returnType: "Object" }),
      ).to.deep.equal({ 1: { v: 3 } });
      expect(
        nested.map((item) => item, { fields: ["v"], order: "v" }),
      ).to.deep.equal([{ v: 1 }, { v: 3 }]);
      const callback = spy();
      nested.forEach(callback, {
        fields: { v: "score" },
        filter: (item) => item.v > 1,
      });
      expect(callback.args).to.deep.equal([[{ score: 3 }, 1]]);
    });
  });
});
