export let theme = "Christmas";

export function setCurrentTheme(s : string) {
  theme = s;
}
export function getCurrentTheme(){
  return theme;
}