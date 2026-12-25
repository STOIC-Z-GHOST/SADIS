// Stock photos for now. Swap the files in /public/photos for the hotel's own before launch (see PHOTOS.md).
export const PHOTOS: Record<string, { src: string; alt: string }> = {
  classic: { src: "/photos/classic.webp", alt: "Classic Room with a king bed and a wood-slatted headboard" },
  deluxe: { src: "/photos/deluxe.webp", alt: "Deluxe Room with a king bed and two blue armchairs" },
  premier: { src: "/photos/premier.webp", alt: "Premier Room on a high floor with floor-to-ceiling windows and city views" },
  "junior-suite": { src: "/photos/junior-suite.webp", alt: "Junior Suite with a bed and a sofa sitting area" },
  "executive-suite": { src: "/photos/executive-suite.webp", alt: "Executive Suite with a living room and a separate bedroom" },
  "diplomatic-suite": { src: "/photos/diplomatic-suite.webp", alt: "Diplomatic Suite with a king bed, carved wooden screens and a blue patterned carpet" },
  "presidential-suite": { src: "/photos/presidential-suite.webp", alt: "Presidential Suite with a lounge area and a bed in one large marble-floored space" },
  lobby: { src: "/photos/lobby.webp", alt: "Sunlit lounge with garden views" },
};
