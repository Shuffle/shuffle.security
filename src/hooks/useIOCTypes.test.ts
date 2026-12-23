import { describe, it, expect } from "vitest";
import { DEFAULT_IOC_TYPES, normalizeDefaultIOCType } from "./useIOCTypes";

const NANO =
  "nano_3t6k35gi95xu6tergt6p69ck76ogmitsa8mnijtpxm9fkcm736xtoncuohr3";

const matches = (name: string, value: string) => {
  const type = DEFAULT_IOC_TYPES.find((t) => t.name === name);
  expect(type?.regex).toBeDefined();
  return new RegExp(type!.regex!).test(value);
};

describe("nano_address IOC type", () => {
  it("matches nano_ and legacy xrb_ addresses", () => {
    expect(matches("nano_address", NANO)).toBe(true);
    expect(matches("nano_address", NANO.replace("nano_", "xrb_"))).toBe(true);
  });

  it("rejects strings of the wrong length or outside the base32 alphabet", () => {
    expect(matches("nano_address", NANO.slice(0, -1))).toBe(false);
    expect(matches("nano_address", `${NANO}3`)).toBe(false);
    expect(matches("nano_address", `${NANO.slice(0, -1)}l`)).toBe(false);
    expect(matches("nano_address", NANO.replace("nano_", "ban_"))).toBe(false);
  });

  it("is not claimed by the other wallet types", () => {
    for (const name of [
      "bitcoin_address",
      "ethereum_address",
      "monero_address",
    ]) {
      expect(matches(name, NANO)).toBe(false);
    }
  });

  it("keeps its default regex when a stored entry has none", () => {
    const normalized = normalizeDefaultIOCType({ name: "nano_address" });
    expect(normalized.regex).toBe(
      DEFAULT_IOC_TYPES.find((t) => t.name === "nano_address")!.regex,
    );
    expect(normalized.category).toBe("other");
  });
});
