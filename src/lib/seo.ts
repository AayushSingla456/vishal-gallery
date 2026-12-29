import type { Metadata } from "next";

export function pageInfo(
  path: string,
  title: string,
  description: string,
): Metadata {
  const url = process.env.SITE_URL
    ? new URL(path, process.env.SITE_URL).href
    : undefined;
  return {
    title,
    description,
    alternates: url ? { canonical: url } : undefined,
    openGraph: {
      title,
      description,
      url,
      siteName: "Vishal Gallery",
      locale: "en_IN",
      type: "website",
    },
    twitter: { card: "summary", title, description },
  };
}

export const guides = new Map([
  [
    "sofas",
    [
      "Compare seat depth, upholstery and sofa layouts at Vishal Gallery in NIT Faridabad. Bring your room measurements or ask about available sizes on WhatsApp.",
      "Will a sectional fit?",
      "Mark the sofa’s footprint on the floor with tape. For an L-shaped sofa, mark the longer side too, then walk from the door to the balcony. Check that the corner leaves a clear path.",
      "Take a photo from the TV wall and measure the narrowest doorway, staircase turn or lift opening on the way in.",
    ],
  ],
  [
    "beds",
    [
      "Plan a bed for your bedroom at Vishal Gallery in Faridabad. Compare frame sizes, headboards and storage clearance before visiting Nehru Ground.",
      "How much room will the bed need?",
      "Measure the whole frame, including the headboard and footboard. A mattress size alone won’t tell you whether the wardrobe doors will open beside the bed.",
      "Bring your mattress dimensions and the height of any windows or switches behind the headboard. For drawer storage, measure how far the drawers can slide out.",
    ],
  ],
  [
    "dining-sets",
    [
      "Explore dining sets in Faridabad at Vishal Gallery. Plan seating, table shape and chair clearance for your dining space before a showroom visit.",
      "How many people can sit comfortably?",
      "Set out chairs where the table will go. Pull one back as if you were sitting down and check whether someone can still walk behind it.",
      "Measure the space between table legs as well as the tabletop. Wide chairs with arms may need more space than you expect, especially at the corners.",
    ],
  ],
  [
    "wardrobes",
    [
      "Plan a wardrobe at Vishal Gallery in NIT Faridabad. Compare sliding and hinged doors, hanging space and shelf layouts for your bedroom.",
      "Sliding or hinged doors?",
      "Measure the gap between your bed and the wardrobe wall. Hinged doors need room to swing open. Sliding doors save floor space, but one panel covers part of the wardrobe at a time.",
      "Note the ceiling height, skirting boards and nearby sockets. Measure your longest hanging garment to work out where a rail and lower shelf could sit.",
    ],
  ],
  [
    "chairs",
    [
      "Compare dining and occasional chairs at Vishal Gallery in Faridabad. Check seat height, back support and armrest clearance for your room.",
      "Will the chair tuck under your table?",
      "Measure from the floor to the lowest edge beneath the tabletop. Compare that measurement with the top of the armrest, especially if the table has a deep wooden rail.",
      "Try sitting with your feet flat and your back supported. For a reading chair, check the depth of the seat and whether your elbows rest naturally on the arms.",
    ],
  ],
]);
