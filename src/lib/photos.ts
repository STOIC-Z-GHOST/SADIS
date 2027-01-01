// Stock photos for now. Swap the files in /public/photos for the hotel's own before launch (see PHOTOS.md).
export const PHOTOS: Record<string, { src: string; alt: string }> = {
  classic: { src: "/photos/classic-bed.webp", alt: "Classic Room with a king bed and two bedside lamps" },
  deluxe: { src: "/photos/deluxe-bed.webp", alt: "Deluxe Room with a king bed and two blue armchairs" },
  premier: { src: "/photos/premier-bed.webp", alt: "Premier Room with a bed facing floor-to-ceiling windows" },
  "junior-suite": { src: "/photos/junior-suite-sofa.webp", alt: "Junior Suite with a bed and a sofa sitting area" },
  "executive-suite": { src: "/photos/executive-suite-bed.webp", alt: "Executive Suite bedroom with a king bed" },
  "diplomatic-suite": { src: "/photos/diplomatic-suite-living.webp", alt: "Diplomatic Suite living and dining area" },
  "presidential-suite": { src: "/photos/presidential-suite-bed.webp", alt: "Presidential Suite with a lounge area and a bed in one large marble-floored space" },
  lobby: { src: "/photos/home-hero.webp", alt: "Sunlit lounge with garden views" },
};

const p = (n: string, alt: string) => ({ src: `/photos/${n}.webp`, alt });
// The first photo should show what the room's description leads with.
const bath = p("bathroom-shower", "Bathroom with a walk-in shower");
const marble = p("bathroom-marble", "Marble bathroom with a bathtub and shower");
export const GALLERY: Record<string, { src: string; alt: string }[]> = {
  classic: [PHOTOS.classic, p("classic-armchair", "Armchair and lamp beside the bed"), bath],
  deluxe: [PHOTOS.deluxe, p("deluxe-striped-chair", "Bed with a striped armchair by the window"), bath],
  premier: [PHOTOS.premier, p("premier-window", "City view from the window"), bath],
  "junior-suite": [PHOTOS["junior-suite"], p("junior-suite-lounge", "Lounge with a cream sofa"), p("junior-suite-open-plan", "Sitting area with the bed beyond"), p("bathroom-tub", "Bathroom with a bathtub")],
  "executive-suite": [PHOTOS["executive-suite"], p("executive-suite-living", "Living room with a sofa and desk"), p("executive-suite-kitchen", "Kitchenette"), bath],
  "diplomatic-suite": [PHOTOS["diplomatic-suite"], p("diplomatic-suite-dining", "Dining table set for ten"), p("diplomatic-suite-meeting", "Meeting table with chairs"), p("diplomatic-suite-bed", "Diplomatic Suite bedroom"), marble],
  "presidential-suite": [PHOTOS["presidential-suite"], p("presidential-suite-lounge", "Lounge with a long sofa and city view"), p("presidential-suite-sitting", "Sitting room with teal sofas"), marble],
};
export const DINING = [p("dining-restaurant", "Dining area with round tables around an indoor tree"), p("dining-coffee-ceremony", "Coffee being poured at a coffee ceremony"), p("dining-table", "Sunlit dining table"), p("dining-lounge-bar", "Lounge and bar")];

// Gallery for any room: known rooms use the bundled photos; a cover photo set in the dashboard replaces the first one.
export function galleryFor(slug: string, name: string, photo?: string | null) {
  const base = GALLERY[slug] ?? [];
  return photo ? [{ src: photo, alt: name }, ...base.slice(1)] : base;
}
