// Post component constants

// Reaction emojis
export const REACTIONS = [
  { key: 'love', icon: '😍' },
  { key: 'fire', icon: '🔥' },
  { key: 'skull', icon: '💀' },
  { key: 'laugh', icon: '😂' },
] as const;

// Reaction container dimensions
export const REACTION_CONTAINER_SIZE = 120;
export const REACTION_ITEM_SIZE = 36;
export const REACTION_MARGIN = 18;

// Timeout durations (in milliseconds)
export const TIMEOUTS = {
  COPIED_INDICATOR: 2000,
  CONFETTI: 1800,
  SKELETON_LOADER: 1500,
  OUTFIT_INFO: 2000,
  MENU_CLOSE: 300,
  REACTION_REFRESH: 500,
} as const;

// Double tap settings
export const DOUBLE_TAP_DELAY = 300;

// Tag colors
export const TAG_COLORS: { [key: string]: string } = {
  business: '#3B82F6',
  classy: '#ffb700ff',
  casual: '#10B981',
  streetwear: '#343434ff',
  glam: '#8B5CF6',
  artistic: '#EF4444',
  beach: '#06B6D4',
  vintage: '#84CC16',
  soft: '#F472B6',
  gothic: '#000000ff',
  summer: '#fba524ff',
};

// Gradients for post effects
export const POST_GRADIENTS: ReadonlyArray<readonly [string, string]> = [
  ['transparent', 'rgba(107, 0, 113, 0.35)'],
] as const;

// Animation durations
export const ANIMATIONS = {
  SPRING_DURATION: 400,
  FADE_DURATION: 300,
  MENU_HEIGHT: 250,
} as const;
