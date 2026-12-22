import type { TeamId } from "../simulation/types";

export interface TeamColors {
  readonly primary: string;
  readonly glow: string;
  readonly uiBg: string;
  readonly label: string;
  readonly symbol: string;
}

export interface PaletteSet {
  readonly red: TeamColors;
  readonly blue: TeamColors;
}

export const STANDARD_PALETTE: PaletteSet = {
  red: {
    primary: "#e63956",
    glow: "#ff4d6d",
    uiBg: "rgba(230, 57, 86, 0.2)",
    label: "CRIMSON",
    symbol: "▲",
  },
  blue: {
    primary: "#2b9eff",
    glow: "#38d9ff",
    uiBg: "rgba(43, 158, 255, 0.2)",
    label: "COBALT",
    symbol: "●",
  },
};

export const COLORBLIND_PALETTE: PaletteSet = {
  red: {
    primary: "#e67e00",
    glow: "#ffaa33",
    uiBg: "rgba(230, 126, 0, 0.22)",
    label: "AMBER",
    symbol: "▲",
  },
  blue: {
    primary: "#3b9eff",
    glow: "#66c2ff",
    uiBg: "rgba(59, 158, 255, 0.22)",
    label: "AZURE",
    symbol: "●",
  },
};

export function getTeamPalette(colorblind: boolean): PaletteSet {
  return colorblind ? COLORBLIND_PALETTE : STANDARD_PALETTE;
}

export function getTeamColor(team: TeamId, colorblind: boolean): TeamColors {
  return getTeamPalette(colorblind)[team];
}
