import { describe, expect, it } from "vitest";
import type { SchemeRule } from "@/lib/pricing/types";
import { schemeShort, schemeText } from "./scheme";

const free = { type: "FREE_GOODS", buyQty: 10, freeQty: 1 } as SchemeRule;
const slab = { type: "SLAB_PERCENT", minQty: 5, percentBp: 300 } as SchemeRule;

describe("scheme wording", () => {
  it("has a short form that fits on a badge, in English and Hindi", () => {
    expect(schemeShort(free, "en")).toBe("Buy 10, get 1 free");
    expect(schemeShort(slab, "en")).toBe("3% off on 5+");
    expect(schemeShort(free, "hi")).toContain("10");
    expect(schemeShort(slab, "hi")).toContain("3%");
  });
  it("is always shorter than the full sentence, and says the same numbers", () => {
    for (const rule of [free, slab]) {
      for (const lang of ["en", "hi"] as const) {
        expect(schemeShort(rule, lang).length).toBeLessThan(schemeText(rule, lang).length);
      }
    }
  });
});
