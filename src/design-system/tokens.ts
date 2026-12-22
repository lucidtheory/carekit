/** CareKit design tokens — single source of truth for colour, spacing, type. */
export const tokens = {
  color: {
    surface: "#ffffff",
    surfaceSubtle: "#f5f7fa",
    ink: "#1a2733",
    inkMuted: "#4d6172",
    primary: "#00589c",
    primaryInk: "#ffffff",
    danger: "#b3261e",
    dangerSurface: "#fdecea",
    warning: "#8a5300",
    warningSurface: "#fff4e0",
    success: "#1d6b3c",
    successSurface: "#e7f4ec",
    focus: "#2e6da4",
    border: "#c8d2dc",
  },
  space: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { sm: 4, md: 8 },
  font: {
    family: "system-ui, -apple-system, sans-serif",
    sizeSm: "0.8125rem",
    sizeMd: "0.9375rem",
    sizeLg: "1.125rem",
  },
} as const;
