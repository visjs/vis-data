import { describe, it } from "vitest";

import { Queue } from "../src/index.ts";

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

describe("Queue", function () {
  it("queue actions", function ({ expect }) {
    const queue = new Queue();

    let count = 0;
    function inc() {
      count++;
    }

    queue.queue(inc);
    expect(count).toBe(0);

    queue.flush();
    expect(count).toBe(1);
  });

  it("queue actions with a delay", async function ({ expect }) {
    const queue = new Queue({ delay: 25 });

    let count = 0;
    function inc() {
      count++;
    }

    queue.queue(inc);
    expect(count).toBe(0);

    await sleep(50);
    expect(count).toBe(1);
  });

  it("queue multiple actions with a delay", async function ({ expect }) {
    const queue = new Queue({ delay: 100 });

    let count = 0;
    function inc() {
      count++;
    }

    queue.queue(inc);
    expect(count).toBe(0);

    await sleep(50);

    queue.queue(inc);
    expect(count).toBe(0);

    // flush should now occur after 100 ms from now, lets test after 75 and 125 ms
    await sleep(75);
    expect(count).toBe(0);

    await sleep(50);
    expect(count).toBe(2);
  });

  it("flush when the configured maximum is exceeded", function ({ expect }) {
    const queue = new Queue({ max: 4 });

    let count = 0;
    function inc() {
      count++;
    }

    queue.queue(inc);
    queue.queue(inc);
    expect(count).toBe(0);

    queue.queue(inc);
    queue.queue(inc);
    queue.queue(inc);
    expect(count).toBe(5);
  });

  it("queue actions with args", function ({ expect }) {
    const queue = new Queue();

    let count = 0;
    function add(value) {
      count += value;
    }

    queue.queue({ fn: add, args: [2] });
    expect(count).toBe(0);

    queue.flush();
    expect(count).toBe(2);
  });

  it("queue actions with args and context", function ({ expect }) {
    const queue = new Queue();

    const obj = {
      count: 0,
      add: function (value) {
        this.count += value;
      },
    };

    queue.queue({ context: obj, fn: obj.add, args: [2] });
    expect(obj.count).toBe(0);

    queue.flush();
    expect(obj.count).toBe(2);
  });

  it("replace functions on an object", function ({ expect }) {
    const queue = new Queue();

    const obj = {
      count: 0,
      add: function (value) {
        this.count += value;
      },
    };

    queue.replace(obj, "add");

    obj.add(3);
    expect(obj.count).toBe(0);

    queue.flush();
    expect(obj.count).toBe(3);
  });

  it("extend an object", function ({ expect }) {
    const obj = {
      count: 0,
      add: function (value) {
        this.count += value;
      },
      subtract: function (value) {
        this.count -= value;
      },
    };

    Queue.extend(obj, { replace: ["add", "subtract"] });

    obj.add(3);
    obj.subtract(1);
    expect(obj.count).toBe(0);

    obj.flush();
    expect(obj.count).toBe(2);
  });

  it("set options in constructor", function ({ expect }) {
    const queue = new Queue({ delay: 3, max: 5 });
    expect(queue.delay).toBe(3);
    expect(queue.max).toBe(5);
  });

  it("set options explicitly", function ({ expect }) {
    const queue = new Queue();
    queue.setOptions({ delay: 3, max: 5 });
    expect(queue.delay).toBe(3);
    expect(queue.max).toBe(5);
  });

  it("set option delay", function ({ expect }) {
    const queue = new Queue();
    queue.setOptions({ delay: 3 });
    expect(queue.delay).toBe(3);
    expect(queue.max).toBe(Infinity);
  });

  it("set option max", function ({ expect }) {
    const queue = new Queue();
    queue.setOptions({ max: 5 });
    expect(queue.delay).toBeNull();
    expect(queue.max).toBe(5);
  });

  it("keeps queued actions after one throws during flush", async function ({
    expect,
  }) {
    const queue = new Queue({ delay: 25 });
    let count = 0;
    queue.queue(function () {
      throw new Error("boom");
    });
    queue.queue(function () {
      count++;
    });

    expect(function () {
      queue.flush();
    }).toThrow("boom");
    expect(count).toBe(0);

    // The surviving action is retried by the delay timer.
    await sleep(50);
    expect(count).toBe(1);
  });

  it("destroy flushes the queue", function ({ expect }) {
    const queue = new Queue({ max: 4 });

    let count = 0;
    function inc() {
      count++;
    }
    queue.queue(inc);
    queue.destroy();
    expect(count).toBe(1);
  });

  it("destroy removes extensions", function ({ expect }) {
    const obj = {
      count: 0,
      add: function (value) {
        this.count += value;
      },
      subtract: function (value) {
        this.count -= value;
      },
    };

    const queue = Queue.extend(obj, { replace: ["add", "subtract"] });
    queue.destroy();
    expect(queue._extended).toBeNull();
  });
});
