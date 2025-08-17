import { start } from "repl";

export const themes = [
  "Streetwear",
  "Minimalist",
  "Retro",
  "Sporty",
  "Boho",
  "Preppy",
  "Monochrome",
  "Denim",
  "Y2K",
  "Business Casual",
  "Grunge",
  "Cottagecore",
  "Athleisure",
  "Punk",
  "Classic",
  "Layered",
  "Pastel",
  "Earth Tones",
  "All Black",
  "All White",
  "Pattern Mix",
  "Oversized",
  "Vintage",
  "Festival",
  "Chic",
  "Urban",
  "Color Pop",
  "Utility",
  "Luxe",
  "Casual Friday"
];

export function getCurrentTheme() {
  const startDate = new Date(2025, 7, 10);
  const now = new Date();
  const msInWeek = 7 * 24 * 60 * 60 * 1000;
  const weekNumber = Math.floor((now.getTime() - startDate.getTime()) / msInWeek);
  return [themes[weekNumber % themes.length], weekNumber+1];
}