import { describe, expect, it } from "vitest";
import { PRODUCT_PHOTOS } from "./product-photo-map";
import { resolveProductImage } from "./product-photos";

describe("which picture a product gets", () => {
  it("every shipped photo is a safe path to a file named after its product code", () => {
    for (const [code, url] of Object.entries(PRODUCT_PHOTOS)) {
      expect(url).toMatch(new RegExp(`^/products/${code}-[0-9a-f]{8}\.webp$`));
    }
  });
  it("uses the app's own photo when the desk has not typed an address", () => {
    const [code, url] = Object.entries(PRODUCT_PHOTOS)[0];
    expect(resolveProductImage(code, null)).toBe(url);
  });
  it("lets a photo address typed by the desk win", () => {
    const [code] = Object.entries(PRODUCT_PHOTOS)[0];
    expect(resolveProductImage(code, "https://example.com/rice.png")).toBe("https://example.com/rice.png");
  });
  it("ignores a stored path to an old file of ours when a newer photo exists", () => {
    const [code, url] = Object.entries(PRODUCT_PHOTOS)[0];
    expect(resolveProductImage(code, `/products/${code}-00000000.webp`)).toBe(url);
  });
  it("shows nothing (so the drawn pack appears) for a product with no photo and no address", () => {
    expect(resolveProductImage("SKU-NOT-A-PRODUCT", null)).toBeNull();
    expect(resolveProductImage("SKU-NOT-A-PRODUCT", "javascript:alert(1)")).toBeNull();
  });
});
