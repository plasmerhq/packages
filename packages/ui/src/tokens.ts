export const PLASMER_TOKENS = {
  light: {
    bg: "#FAF9F6",
    surface: "#FFFFFF",
    text: "#1C1917",
    accent: "#7E22CE",
    accent2: "#0F766E",
  },
  dark: {
    bg: "#121114",
    surface: "#1A191D",
    text: "#FAF9F6",
    accent: "#A855F7",
    accent2: "#2DD4BF",
  },
  highContrast: {
    bg: "#000000",
    surface: "#000000",
    text: "#FFFFFF",
    accent: "#FFE600",
    accent2: "#FFE600",
  },
  radius: {
    button: "10px",
    card: "14px",
  },
  font: {
    heading: '"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif',
    body: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
} as const;

export type ThemeMode = "light" | "dark" | "system" | "high-contrast";

export const THEME_STORAGE_KEY = "plasmer-theme";

export function resolveTheme(mode: ThemeMode): "light" | "dark" | "high-contrast" {
  if (mode === "system") {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) return "dark";
    return "light";
  }
  return mode;
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const resolved = resolveTheme(mode);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved === "dark" ? "dark" : "light";
}

export function getStoredTheme(): ThemeMode {
  if (typeof localStorage === "undefined") return "light";
  const v = localStorage.getItem(THEME_STORAGE_KEY);
  if (v === "light" || v === "dark" || v === "system" || v === "high-contrast") return v;
  return "light";
}

export function setStoredTheme(mode: ThemeMode): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(THEME_STORAGE_KEY, mode);
}

/** Inline script string for no-FOUC theme boot in <head>. */
export const THEME_BOOT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var m=localStorage.getItem(k)||'light';var r=m;if(m==='system'){r=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=r;document.documentElement.style.colorScheme=r==='dark'?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;
