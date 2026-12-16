import { art } from "./model.js";

// The drawings are indexed by the original costume, not the editable character name.
const fullFigures = {
  luna: art.hood,
  kai: "/art/figures/kai.png",
  mira: "/art/figures/mira.png",
  sylvia: "/art/figures/sylvia.png",
  aster: "/art/figures/aster.png",
};
export const angles = [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 180];
export const lastView = angles.length - 1;
// Reverse at the endpoints, keeping the same drawing for each angle on the way back.
const forward = angles.map((_, i) => i);
export const turnCycle = [...forward, ...forward.slice(1, -1).reverse()];

export function frameSet(id, look) {
  if (!look.image || fullFigures[id] !== look.image) return null;
  return "/art/frames/" + id + "/";
}

const covers = {
  luna: art.luna,
  kai: art.kai,
  mira: art.mira,
  sylvia: art.sheet,
  aster: art.sheet,
};
export function cardFrames(who, look) {
  return who.cover === covers[who.id] ? frameSet(who.id, look) : null;
}

export function dragView(start, dx, width) {
  // A half turn fits between the middle and either edge of the card.
  const offset = Math.round((dx * lastView) / (width * 0.47));
  const position =
    start === 0
      ? Math.abs(offset)
      : start === lastView
        ? lastView - Math.abs(offset)
        : start - offset;
  return Math.min(lastView, Math.max(0, position));
}

// Hold the signature pose, then return to the starting stance and rest.
export const poses = [1, 2, 3, 4, 5, 4, 3, 2, 1];
export const holds = [300, 230, 280, 230, 850, 210, 230, 210, 620];
