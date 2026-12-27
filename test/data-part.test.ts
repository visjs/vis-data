import { describe, it } from "vitest";

import { DataSet, DataView } from "../src/index.ts";

describe("Data part edge cases", function (): void {
  const ds = new DataSet([]);
  const dv = new DataView(ds);
  [
    { name: "Data set", dp: ds },
    { name: "Data view", dp: dv },
  ].forEach(({ name, dp }): void => {
    describe(name, function (): void {
      it("trigger *", function ({ expect }): void {
        expect((): void => {
          (dp as any)._trigger("*", {});
        }, "It shoudn‘t be possible to trigger * event.").toThrow();
      });

      it("on/off with falsy invalid callback", function ({ expect }): void {
        dp.on("add", false as any);
        expect((): void => {
          (dp as any)._trigger("add", {});
        }, "Invalid callbacks shoudn‘t be called.").not.toThrow();
        dp.off("add", false as any);
      });

      it("on/off with truthy invalid callback", function ({ expect }): void {
        const callback = Symbol("Invalid callback");
        dp.on("add", callback as any);
        expect((): void => {
          (dp as any)._trigger("add", {});
        }, "Invalid callbacks shoudn‘t be called.").not.toThrow();
        dp.off("add", callback as any);
      });

      it("off with not registered callback", function ({ expect }): void {
        expect((): void => {
          dp.off("add", (): void => {});
        }, "Callbacks that are not registered shoudn‘t cause problems.").not.toThrow();
      });

      it("callbacks shoudn’t have access to this", function ({ expect }): void {
        dp.on("add", function (this: any): void {
          expect(this).toBeUndefined();
        });
        (dp as any)._trigger("add", {});
      });
    });
  });
});
