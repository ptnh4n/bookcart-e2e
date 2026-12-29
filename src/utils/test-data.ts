import crypto from "node:crypto";

export interface RegistrationPayload {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  confirmPassword: string;
  gender: "Male" | "Female";
}

export interface ShippingAddress {
  name: string;
  addressLine1: string;
  addressLine2: string;
  pincode: string;
  state: string;
}

/**
 * Generates a unique username respecting BookCart's SQL Server `varchar(20)` column limit.
 */
export function generateUniqueUsername(prefix = "qa"): string {
  const token = crypto.randomBytes(5).toString("hex"); // 10 hex chars
  const raw = `${prefix}_${token}`;
  return raw.slice(0, 20);
}

/**
 * Password satisfies BookCart regex: >= 8 chars, 1 uppercase, 1 lowercase, 1 digit.
 */
export function buildUserRegistration(
  overrides: Partial<RegistrationPayload> = {},
): RegistrationPayload {
  const password = overrides.password ?? "TestPass123";
  return {
    firstName: "Ava",
    lastName: "Tester",
    username: generateUniqueUsername("qa"),
    password,
    confirmPassword: overrides.confirmPassword ?? password,
    gender: "Female",
    ...overrides,
  };
}

/**
 * Pincode matches BookCart Checkout regex: `^[1-9][0-9]{5}$`.
 */
export function buildShippingAddress(
  overrides: Partial<ShippingAddress> = {},
): ShippingAddress {
  return {
    name: "Ava Tester",
    addressLine1: "42 Quality Street",
    addressLine2: "Suite 7B",
    pincode: "560001",
    state: "Karnataka",
    ...overrides,
  };
}

export const CATEGORIES = [
  "Biography",
  "Fiction",
  "Mystery",
  "Fantasy",
  "Romance",
] as const;

export const SEEDED_SEARCH_TERM = "Harry Potter";
export const SEEDED_BOOK_TITLE = "Harry Potter and the Philosopher's Stone";
export const SECOND_SEEDED_BOOK_TITLE = "Slayer";

