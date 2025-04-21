/**
 * Typography utility functions and constants
 */

// Font families
export const FONTS = {
  body: "Catamaran, sans-serif",
  heading: "Vollkorn, serif",
};

// Font weights for Catamaran
export const CATAMARAN_WEIGHTS = {
  thin: 100,
  extraLight: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
  extraBold: 800,
  black: 900,
};

// Font weights for Vollkorn
export const VOLLKORN_WEIGHTS = {
  regular: 400,
  medium: 500,
  semiBold: 600,
  bold: 700,
  extraBold: 800,
  black: 900,
};

// Helper functions
export function getBodyFontClass(weight: number = 400): string {
  return `font-catamaran font-[${weight}]`;
}

export function getHeadingFontClass(weight: number = 700): string {
  return `font-vollkorn font-[${weight}]`;
}

// Typography scale
export const TEXT_SIZES = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
  "4xl": "text-4xl",
  "5xl": "text-5xl",
  "6xl": "text-6xl",
};

// Common typography combinations
export const TYPOGRAPHY = {
  h1: `${getHeadingFontClass(700)} ${TEXT_SIZES["4xl"]} md:${TEXT_SIZES["5xl"]} lg:${TEXT_SIZES["6xl"]} tracking-tight`,
  h2: `${getHeadingFontClass(600)} ${TEXT_SIZES["3xl"]} md:${TEXT_SIZES["4xl"]} tracking-tight`,
  h3: `${getHeadingFontClass(600)} ${TEXT_SIZES["2xl"]} md:${TEXT_SIZES["3xl"]} tracking-tight`,
  h4: `${getHeadingFontClass(600)} ${TEXT_SIZES.xl} md:${TEXT_SIZES["2xl"]} tracking-tight`,
  subtitle1: `${getBodyFontClass(500)} ${TEXT_SIZES.xl} leading-relaxed`,
  subtitle2: `${getBodyFontClass(500)} ${TEXT_SIZES.lg} leading-relaxed`,
  body1: `${getBodyFontClass(400)} ${TEXT_SIZES.base} leading-relaxed`,
  body2: `${getBodyFontClass(400)} ${TEXT_SIZES.sm} leading-relaxed`,
  button: `${getBodyFontClass(600)} ${TEXT_SIZES.sm} uppercase tracking-wider`,
  caption: `${getBodyFontClass(400)} ${TEXT_SIZES.xs} leading-relaxed`,
  overline: `${getBodyFontClass(400)} ${TEXT_SIZES.xs} uppercase tracking-wider`,
}; 