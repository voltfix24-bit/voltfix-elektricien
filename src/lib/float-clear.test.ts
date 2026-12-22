import { describe, expect, it, vi } from "vitest";
import {
  getFloatClearBlocks,
  getFloatClearBlocksServer,
  keepFloatClear,
  subscribeFloatClear,
} from "./float-clear";

describe("blokken waar de zwevende knop niet overheen mag", () => {
  it("meldt een blok aan en weer af, en waarschuwt de knop beide keren", () => {
    const listener = vi.fn();
    const stop = subscribeFloatClear(listener);
    const a = {} as Element;
    const b = {} as Element;
    const forgetA = keepFloatClear(a)!;
    const forgetB = keepFloatClear(b)!;
    expect(getFloatClearBlocks()).toEqual([a, b]);
    forgetA();
    expect(getFloatClearBlocks()).toEqual([b]);
    expect(listener).toHaveBeenCalledTimes(3);
    stop();
    forgetB();
    expect(getFloatClearBlocks()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("geeft zonder wijziging dezelfde lijst terug en op de server altijd een lege", () => {
    expect(getFloatClearBlocks()).toBe(getFloatClearBlocks());
    expect(getFloatClearBlocksServer()).toEqual([]);
    expect(keepFloatClear(null)).toBeUndefined();
  });
});
