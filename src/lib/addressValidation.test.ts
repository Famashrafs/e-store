import { describe, expect, it } from "vitest";
import {
  emptyAddress,
  formatAddressLine,
  validateAddress,
} from "./addressValidation";

const good = {
  fullName: "Fam Ashraf",
  phone: "+20 100 145 9720",
  street: "24 Sharia El-Geish, flat 3",
  city: "Assiut",
  postalCode: "71515",
  notes: "Call on arrival",
};

describe("validateAddress", () => {
  it("accepts a complete address", () => {
    expect(validateAddress(good)).toEqual({});
  });

  it("accepts a phone number written with spaces, dashes and brackets", () => {
    expect(validateAddress({ ...good, phone: "(010) 014-5972" })).toEqual({});
  });

  it("asks for every required field when the form is empty", () => {
    const errors = validateAddress(emptyAddress);

    expect(Object.keys(errors).sort()).toEqual([
      "city",
      "fullName",
      "phone",
      "postalCode",
      "street",
    ]);
  });

  it("rejects a phone number that is too short", () => {
    expect(validateAddress({ ...good, phone: "12345" }).phone).toBeDefined();
  });

  it("rejects a postal code with symbols in it", () => {
    expect(
      validateAddress({ ...good, postalCode: "715!15" }).postalCode
    ).toBeDefined();
  });

  it("keeps the delivery note under 300 characters", () => {
    expect(
      validateAddress({ ...good, notes: "a".repeat(301) }).notes
    ).toBeDefined();
    expect(validateAddress({ ...good, notes: "a".repeat(300) })).toEqual({});
  });

  it("ignores surrounding whitespace", () => {
    expect(
      validateAddress({ ...good, fullName: "  Fam Ashraf  ", city: " Assiut " })
    ).toEqual({});
  });
});

describe("formatAddressLine", () => {
  it("joins street, city and postal code", () => {
    expect(formatAddressLine(good)).toBe(
      "24 Sharia El-Geish, flat 3, Assiut, 71515"
    );
  });

  it("skips blank parts", () => {
    expect(formatAddressLine({ ...good, postalCode: "" })).toBe(
      "24 Sharia El-Geish, flat 3, Assiut"
    );
  });
});
