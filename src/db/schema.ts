import { pgTable, pgEnum, serial, text, integer, boolean, date, timestamp, uuid, primaryKey, jsonb, doublePrecision } from "drizzle-orm/pg-core";
import type { Extras } from "../lib/perks";

export const seasonKind = pgEnum("season_kind", ["high", "peak"]);
export const offerKind = pgEnum("offer_kind", ["long_stay", "early_booking", "weekend_breakfast"]);
// What guests ask for from "My stay", worked through by staff.
export const guestRequests = pgTable("guest_requests", {
  id: serial("id").primaryKey(),
  ref: text("ref").notNull(),
  kind: text("kind").$type<"car" | "flight" | "refund">().notNull(),
  detail: text("detail").notNull(),
  at: text("at").notNull(), // local date/time the request is for, or the refund deadline
  status: text("status").$type<"new" | "confirmed" | "declined" | "done">().notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// A paid backup booking waiting for a sold-out room.
export const waitlist = pgTable("waitlist", {
  id: serial("id").primaryKey(),
  backupRef: text("backup_ref").notNull(),
  roomTypeId: integer("room_type_id").notNull(),
  status: text("status").$type<"waiting" | "offered" | "done" | "expired" | "left">().notNull().default("waiting"),
  offeredRef: text("offered_ref"),
  checkoutUrl: text("checkout_url"),
  offerExpiresAt: timestamp("offer_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const foodOrders = pgTable("food_orders", {
  id: serial("id").primaryKey(),
  ref: text("ref").notNull(),
  txRef: text("tx_ref").notNull().unique(),
  room: text("room").notNull(), // typed by the guest
  items: jsonb("items").$type<{ id: string; name: string; qty: number; free: number }[]>().notNull(),
  deliverAt: text("deliver_at").notNull(), // Addis date and time
  asap: boolean("asap").notNull().default(true),
  total: integer("total").notNull(),
  status: text("status").$type<"unpaid" | "new" | "preparing" | "delivered" | "cancelled">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// A paid booking whose room the hotel can no longer give. One choice per booking: refund or move.
export const relocations = pgTable("relocations", {
  id: serial("id").primaryKey(),
  ref: text("ref").notNull().unique(),
  status: text("status").$type<"open" | "refunded" | "moved">().notNull().default("open"),
  newRef: text("new_ref"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookingStatus = pgEnum("booking_status", ["pending", "paid", "review", "cancelled", "expired"]);

// Low season = the room's baseRate. High/peak seasons override it on their dates.
// One-time codes for returning-guest perks.
export const perkCodes = pgTable("perk_codes", {
  email: text("email").primaryKey(),
  codeHash: text("code_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  day: text("day").notNull(),
  sends: integer("sends").notNull().default(1),
});

export const roomTypes = pgTable("room_types", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  units: integer("units").notNull(),
  baseRate: integer("base_rate").notNull(), // ETB per night, low season
  blurb: text("blurb").notNull().default(""),
  breakfastRate: integer("breakfast_rate").notNull().default(0), // ETB per guest per night; 0 = not offered
  bedChoice: boolean("bed_choice").notNull().default(false), // guest can ask for King or Twin
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true), // false = hidden from the website (rooms are hidden, never deleted)
  tier: text("tier"), // perks: standard, suite or top
  // Empty means the sample default in lib/room-info.
  size: integer("size"),
  maxAdults: integer("max_adults"),
  maxChildren: integer("max_children"),
  maxGuests: integer("max_guests"),
  features: jsonb("features").$type<string[]>(),
  photo: text("photo"), // optional cover photo: "/photos/x.webp" or an https link
});

export const offers = pgTable("offers", {
  id: serial("id").primaryKey(),
  kind: offerKind("kind").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""), // blank = written automatically from the numbers
  percent: integer("percent").notNull().default(0),
  minNights: integer("min_nights").notNull().default(0),
  daysAhead: integer("days_ahead").notNull().default(0),
  freeGuests: integer("free_guests").notNull().default(0),
  active: boolean("active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  kind: seasonKind("kind").notNull(),
  startsOn: date("starts_on").notNull(),
  endsOn: date("ends_on").notNull(), // inclusive
  priority: integer("priority").notNull().default(0), // higher wins when ranges overlap
});

export const seasonRates = pgTable("season_rates", {
  seasonId: integer("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
  roomTypeId: integer("room_type_id").notNull().references(() => roomTypes.id, { onDelete: "cascade" }),
  nightlyRate: integer("nightly_rate").notNull(),
}, (t) => [primaryKey({ columns: [t.seasonId, t.roomTypeId] })]);

export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  ref: text("ref").notNull().unique(),
  txRef: text("tx_ref").notNull().unique(),
  roomTypeId: integer("room_type_id").notNull().references(() => roomTypes.id),
  checkIn: date("check_in").notNull(),
  checkOut: date("check_out").notNull(),
  guests: integer("guests").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  notes: text("notes"),
  bedType: text("bed_type"), // "king" | "twin" request, null when the room has no bed choice
  breakfast: boolean("breakfast").notNull().default(false),
  groupRef: text("group_ref"), // links the two bookings of a two-room stay
  extras: jsonb("extras").$type<Extras>(), // perks and paid add-ons
  offers: text("offers"), // names of the offers applied to this booking
  credit: integer("credit").notNull().default(0), // already paid on a backup booking this one replaces
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }), // a paid booking that was cancelled; payment retries must not revive it
  emailSentAt: timestamp("email_sent_at", { withTimezone: true }), // set once the confirmation email went out
  total: integer("total").notNull(), // ETB, whole birr
  status: bookingStatus("status").notNull().default("pending"),
  holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// The last good exchange rate (one row): 1 ETB in each currency. For estimates only.
export const fxRates = pgTable("fx_rates", {
  id: integer("id").primaryKey(),
  usd: doublePrecision("usd").notNull(),
  gbp: doublePrecision("gbp").notNull(),
  source: text("source").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
});
