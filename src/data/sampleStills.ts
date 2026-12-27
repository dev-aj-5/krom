export interface SampleStill {
  id: string
  index: string
  title: string
  mood: string
  src: string
  videoSrc?: string
  alt: string
  inputLabel: string
  strength: number
  beforeFilter: string
}

export const SAMPLE_STILLS: SampleStill[] = [
  {
    id: 'neon-night',
    index: '01',
    title: 'NEON RAIN',
    mood: 'Cool slate asphalt | emerald & amber practicals',
    src: '/stills/neon-night.jpg',
    alt: 'Rain-soaked Tokyo crosswalk at night reflecting teal, emerald, and warm amber neon signs',
    inputLabel: 'S-LOG3',
    strength: 72,
    beforeFilter: 'saturate(0.28) contrast(0.74) brightness(1.1) hue-rotate(-6deg)',
  },
  {
    id: 'track-night',
    index: '02',
    title: 'REDLINE',
    mood: 'Indigo twilight | molten orange & crimson streaks',
    src: '/stills/track-night.jpg',
    alt: 'Long-exposure race car speeding past glowing red and orange light streaks under a twilight sky',
    inputLabel: 'REC.709',
    strength: 68,
    beforeFilter: 'saturate(0.30) contrast(0.72) brightness(1.12)',
  },
  {
    id: 'golden-hour',
    index: '03',
    title: 'AMBER WINDOW',
    mood: 'Backlit honey warmth | lifted charcoal shadows',
    src: '/stills/golden-hour.jpg',
    alt: 'Silhouette of a cat by a window bathed in intense golden-hour sunset flare',
    inputLabel: 'FLAT',
    strength: 64,
    beforeFilter: 'saturate(0.26) contrast(0.75) brightness(1.04) sepia(0.04)',
  },
  {
    id: 'peeper-eddie',
    index: '04',
    title: 'PEEPER & EDDIE',
    mood: 'Lush daylight green | cobalt & amber accents',
    src: '/stills/peeper-eddie-poster.jpg',
    videoSrc: '/video/cats-slot4.mp4',
    alt: 'Two fluffy cats in blue and yellow outfits resting on bright green grass in daylight video footage',
    inputLabel: 'REC.709',
    strength: 66,
    beforeFilter: 'saturate(0.26) contrast(0.74) brightness(1.08)',
  },
]
