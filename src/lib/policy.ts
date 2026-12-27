// SAMPLE rules and contacts: replace before real bookings. Used by checkout, the terms page and the confirmation email.
export const CONTACT = { email: "reservations@example.com", phone: "+251 11 000 0000" };
export const CONDITIONS: [string, string][] = [
  ["Cancellation", `Free cancellation up to 48 hours before check-in (by 2:00 PM Addis Ababa time, two days before arrival). Cancel online under “My stay” with your booking code. To change dates, email ${CONTACT.email} or call ${CONTACT.phone}. Later cancellations and no-shows are charged the first night. Refunds are sent within 10 business days.`],
  ["Check-in and check-out", "Check in from 2:00 PM. Check out by 12:00 noon."],
  ["Children", "Children under the age of 5 eat free, and ages 5–11 pay half price for meal add-ons."],
  ["Payment", "Full payment is taken at booking, through Chapa."],
];
