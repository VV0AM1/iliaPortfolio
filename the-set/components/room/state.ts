/** Shared by the page and the 3D scene without re-rendering: the page writes, the scene eases towards it. */
export const room = { scroll: 0, x: 0, y: 0, still: false, picked: -1, hover: -1, ready: false };
/** Where the story stops along the scroll (0 to 1). */
export const CUE = { shelfFrom: 0.1, shelf: 0.42, shelfTo: 0.58, window: 0.95 };
