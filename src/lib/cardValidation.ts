/**
 * Card fields are checked here before the order is placed. Nothing in this
 * file leaves the browser: the order API only ever receives product ids and
 * quantities, so no card detail is stored or sent.
 */

export interface CardFields {
  holderName: string;
  cardNumber: string;
  month: string;
  year: string;
  cvv: string;
}

export type CardErrors = Partial<Record<keyof CardFields, string>>;

/** Digits only, so a number typed with spaces or dashes still checks out. */
export function digitsOnly(value: string): string {
  return value.replace(/\D+/g, "");
}

/** The Luhn check every card number passes; it catches most typing mistakes. */
export function passesLuhn(digits: string): boolean {
  if (digits.length < 12) {
    return false;
  }

  let sum = 0;
  let double = false;

  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let value = Number(digits[index]);

    if (double) {
      value *= 2;

      if (value > 9) {
        value -= 9;
      }
    }

    sum += value;
    double = !double;
  }

  return sum % 10 === 0;
}

/** Two digits for the year, as the field shows them. */
export function yearOptions(now: Date = new Date(), span = 12): string[] {
  const start = now.getFullYear();

  return Array.from({ length: span }, (_, index) =>
    String(start + index).slice(-2)
  );
}

export function validateCard(
  fields: CardFields,
  now: Date = new Date()
): CardErrors {
  const errors: CardErrors = {};
  const number = digitsOnly(fields.cardNumber);

  if (fields.holderName.trim().length < 2) {
    errors.holderName = "Enter the name printed on the card";
  }

  if (number.length === 0) {
    errors.cardNumber = "Card number is required";
  } else if (number.length < 13 || number.length > 19) {
    errors.cardNumber = "A card number has 13 to 19 digits";
  } else if (!passesLuhn(number)) {
    errors.cardNumber = "That card number does not check out";
  }

  const month = Number(fields.month);
  const year = Number(fields.year);

  if (!fields.month || !fields.year) {
    errors.month = "Choose the expiry month and year";
  } else if (!Number.isInteger(month) || month < 1 || month > 12) {
    errors.month = "Choose a month between 01 and 12";
  } else if (!Number.isInteger(year)) {
    errors.year = "Choose the expiry year";
  } else {
    // A card is valid through the last day of its month.
    const expiry = new Date(2000 + year, month, 1);
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    if (expiry <= startOfThisMonth) {
      errors.month = "That card has expired";
    }
  }

  const cvvDigits = digitsOnly(fields.cvv);

  if (cvvDigits.length < 3 || cvvDigits.length > 4) {
    errors.cvv = "CVV is the 3 or 4 digits on the back";
  }

  return errors;
}
