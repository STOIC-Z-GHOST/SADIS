import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { DINING, GALLERY, PHOTOS } from "@/lib/photos";
import Grid from "./Grid";

export const metadata = { title: "Gallery · Sadis" };

// Built from the photos already used on the site, so there is one place to replace them.
const rooms = [...new Map(Object.values(GALLERY).flat().map((p) => [p.src, p])).values()];
const hotel = [
  { src: "/photos/hero-lounge.webp", alt: "Lounge with a fire table under a curved wooden ceiling" },
  { src: "/photos/arrival-lobby.webp", alt: "Lobby with lifts, wood panelling and a curved counter" },
  { src: "/photos/lobby-black-gold.webp", alt: "Black and gold lobby with a large plant" },
  PHOTOS.lobby,
  { src: "/photos/hotel-exterior.webp", alt: "Hotel windows lit at dusk" },
  { src: "/photos/fitness.webp", alt: "Fitness room with treadmills and weight machines" },
  { src: "/photos/towels.webp", alt: "Folded towels" },
];
const GROUPS = [
  ["Rooms and suites", rooms],
  ["Dining", DINING],
  ["Hotel", hotel],
  ["Addis Ababa", [{ src: "/photos/addis-view.webp", alt: "Addis Ababa skyline at sunset" }]],
] as const;

export default function Gallery() {
  return (
    <>
      <Header />
      <main className="wrap pad">
        <h1>Gallery</h1>
        <Grid photos={GROUPS.flatMap(([group, list]) => list.map((p) => ({ src: p.src, alt: p.alt, group })))} groups={GROUPS.map(([g]) => g)} />
      </main>
      <Footer />
    </>
  );
}
