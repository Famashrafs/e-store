import { describe, expect, it } from "vitest";
import {
  digitsOnly,
  passesLuhn,
  validateCard,
  yearOptions,
  type CardFields,
} from "./cardValidation";

const NOW = new Date(2026, 11, 10); // 10 December 2026

function fields(overrides: Partial<CardFields> = {}): CardFields {
  return {
    holderName: "Fam Ashraf",
    cardNumber: "4242 4242 4242 4242",
    month: "09",
    year: "28",
    cvv: "123",
    ...overrides,
  };
}

describe("card validation", () => {
  it("accepts a well formed card", () => {
    expect(validateCard(fields(), NOW)).toEqual({});
  });

  it("requires the card number, expiry and cvv", () => {
    const errors = validateCard(
      fields({ cardNumber: "", month: "", year: "", cvv: "" }),
      NOW
    );

    expect(errors.cardNumber).toBe("Card number is required");
    expect(errors.month).toBe("Choose the expiry month and year");
    expect(errors.cvv).toBe("CVV is the 3 or 4 digits on the back");
  });

  it("rejects a number that fails the Luhn check", () => {
    expect(
      validateCard(fields({ cardNumber: "4242424242424241" }), NOW).cardNumber
    ).toBe("That card number does not check out");
  });

  it("rejects a card that expired last month", () => {
    expect(validateCard(fields({ month: "11", year: "26" }), NOW).month).toBe(
      "That card has expired"
    );
  });

  it("accepts a card that expires this month", () => {
    expect(
      validateCard(fields({ month: "12", year: "26" }), NOW).month
    ).toBeUndefined();
  });

  it("requires a name on the card", () => {
    expect(validateCard(fields({ holderName: " " }), NOW).holderName).toBe(
      "Enter the name printed on the card"
    );
  });

  it("strips spaces and dashes from a number", () => {
    expect(digitsOnly("4242-4242 4242_4242")).toBe("4242424242424242");
    expect(passesLuhn("4242424242424242")).toBe(true);
  });

  it("offers this year and the years after it", () => {
    expect(yearOptions(NOW, 3)).toEqual(["26", "27", "28"]);
  });
});
