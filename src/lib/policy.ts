// SAMPLE rules and contacts: replace before real bookings. Used by checkout, the terms page and the confirmation email.
export const CONTACT = { email: "reservations@sadis.bot.cd", phone: "+251 11 000 0000" };
const HOW = `Cancel online under “My stay”. To change dates, email ${CONTACT.email} or call ${CONTACT.phone}. Refunds are sent within 10 business days.`;
export const CANCEL = {
  flex: ["Flexible rate", `Free cancellation until 48 hours before check-in (2:00 PM Addis Ababa time, two days before arrival). After that, and for no-shows, the first night is charged. ${HOW}`],
  holiday: ["Holiday dates", `Applies to the whole stay if any night is a holiday. 14 days or more before check-in: full refund. 7 to 14 days: 50% is charged. Under 7 days, or no-show: no refund. Bookings made at least 7 days ahead can be cancelled free for 24 hours. ${HOW}`],
  nonref: ["Non-refundable rate", "No refund if you cancel or do not arrive."],
} as const;
export const conditionsFor = (kind?: keyof typeof CANCEL): [string, string][] => [
  ...(kind ? [CANCEL[kind]] : Object.values(CANCEL)).map(([t, d]): [string, string] => [`Cancellation: ${t}`, d]),
  ...CONDITIONS,
];
export const CONDITIONS: [string, string][] = [
  ["Check-in and check-out", "Check in from 2:00 PM. Check out by 12:00 noon."],
  ["Late checkout on Sunday", "Checkout is 3:00 PM when you leave on a Sunday and you stay in a suite, stay 3 nights or more, or booked as a verified returning guest. It is added to your booking automatically."],
  ["Weekend brunch", "On Saturday and Sunday the included breakfast is served as brunch until 2:00 PM."],
  ["Children", "Children under the age of 5 eat free, and ages 5–11 pay half price for meal add-ons."],
  ["Payment", "Full payment is taken at booking, through Chapa."],
];
