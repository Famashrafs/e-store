/**
 * The ship-to fields are checked here before the order is placed, so the
 * customer sees what to fix without a round trip. The server validates the
 * same fields again and stays the authority.
 */

import type { ShippingAddress } from "../types";

export type AddressErrors = Partial<Record<keyof ShippingAddress, string>>;

/** Same shape the server accepts: digits with optional + ( ) spaces dashes. */
const PHONE_PATTERN = /^[+()\d][\d\s()-]{6,19}$/;
const POSTAL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/;

export const emptyAddress: ShippingAddress = {
  fullName: "",
  phone: "",
  street: "",
  city: "",
  postalCode: "",
  notes: "",
};

export function validateAddress(
  address: ShippingAddress
): AddressErrors {
  const errors: AddressErrors = {};
  const fullName = address.fullName.trim();
  const phone = address.phone.trim();
  const street = address.street.trim();
  const city = address.city.trim();
  const postalCode = address.postalCode.trim();

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = "Enter the name the order is for";
  }

  if (!PHONE_PATTERN.test(phone)) {
    errors.phone = "Enter a phone number the courier can call";
  }

  if (street.length < 4 || street.length > 140) {
    errors.street = "Enter the street and building number";
  }

  if (city.length < 2 || city.length > 60) {
    errors.city = "Enter the city";
  }

  if (!POSTAL_PATTERN.test(postalCode)) {
    errors.postalCode = "Enter the postal code";
  }

  if (address.notes.trim().length > 300) {
    errors.notes = "Keep the delivery note under 300 characters";
  }

  return errors;
}

/** One line for an order summary: street, city, postal code. */
export function formatAddressLine(address: ShippingAddress): string {
  return [address.street.trim(), address.city.trim(), address.postalCode.trim()]
    .filter(Boolean)
    .join(", ");
}
