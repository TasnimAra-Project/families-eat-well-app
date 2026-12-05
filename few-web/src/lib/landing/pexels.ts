export function pexelsSrc(id: number, width: number) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}

export const HERO_PHOTOS = {
  pregnant: {
    id: 7485094,
    alt: "A pregnant woman making a fresh salad at her kitchen counter",
    credit: "Matilda Wormwood on Pexels",
  },
  motherBaby: {
    id: 7282812,
    alt: "A mother holding her baby close in a bright kitchen",
    credit: "Sarah Chai on Pexels",
  },
  bowl: {
    id: 9218762,
    alt: "A colorful bowl of chickpeas, spinach and roasted squash",
    credit: "Loren Castillo on Pexels",
  },
} as const;