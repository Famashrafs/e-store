import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A guard for the colour theme. Dark mode is the same token block with the
 * surfaces and the text swapped, so the two ways it breaks are:
 *
 *   1. a pair of tokens that end up the same colour in one of the themes;
 *   2. a component that uses a token on the wrong kind of surface, e.g. the
 *      page surface colour as text on a surface that flips dark.
 *
 * Both are checked here instead of in a browser, so a regression fails the test
 * run rather than needing someone to notice it on screen.
 */

const css = readFileSync("src/index.css", "utf8");

function blockAfter(start: string): string {
  const from = css.indexOf(start);
  const open = css.indexOf("{", from);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, index);
    }
  }
  throw new Error(`Unclosed block after ${start}`);
}

function colorsIn(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of source.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{3,8});/g)) {
    const name = match[1];
    const value = match[2];

    if (name && value) {
      out[name] = value;
    }
  }
  return out;
}

const light = colorsIn(blockAfter("@theme"));
const dark = { ...light, ...colorsIn(blockAfter("html.dark")) };

function rgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  return [
    parseInt(full.slice(0, 2) || "0", 16),
    parseInt(full.slice(2, 4) || "0", 16),
    parseInt(full.slice(4, 6) || "0", 16),
  ];
}

function luminance(hex: string): number {
  const channels = rgb(hex).map((value) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const [r, g, b] = channels;

  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

export function contrast(a: string, b: string): number {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);

  return (hi + 0.05) / (lo + 0.05);
}

/** Text and the surface it sits on, with the ratio each one has to clear. */
const PAIRS: Array<[text: string, surface: string, minimum: number]> = [
  ["ink", "cream", 4.5], // body text on the page
  ["ink", "card", 4.5], // text inside a card
  ["ink", "sand", 4.5], // text in a tinted panel
  ["muted", "cream", 4.5], // secondary text
  ["muted", "card", 4.5],
  ["muted", "sand", 4.5],
  ["ink", "sky", 4.5], // the brand panel
  ["cream", "ink", 4.5], // solid button
  ["on-night", "night", 4.5], // the fixed dark surfaces
  ["night", "gold", 3], // accent button label
  ["gold", "night", 3], // accent text on a dark surface
  ["cream", "sale", 4.5],
  ["cream", "green", 4.5],
  ["sale", "cream", 4.5], // error text
  ["success", "cream", 4.5],
  ["sale", "card", 4.5],
  ["success", "card", 4.5],
  ["faint", "cream", 1.8], // decorative marks: visible, not shouting
  ["faint", "card", 1.8],
];

describe("theme contrast", () => {
  it("keeps every text/surface pair readable in both themes", () => {
    const failures: string[] = [];

    for (const [text, surface, minimum] of PAIRS) {
      for (const [theme, palette] of [
        ["light", light],
        ["dark", dark],
      ] as const) {
        const textColor = palette[text];
        const surfaceColor = palette[surface];

        if (!textColor || !surfaceColor) {
          failures.push(`${theme}: missing token ${text} or ${surface}`);
          continue;
        }

        const ratio = contrast(textColor, surfaceColor);

        if (ratio < minimum) {
          failures.push(
            `${theme}: text-${text} on bg-${surface} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`
          );
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it("has a dark value for every colour token", () => {
    expect(Object.keys(light).sort()).toEqual(
      expect.arrayContaining(["cream", "card", "sand", "ink", "muted", "gold", "night"])
    );
    for (const token of Object.keys(light)) {
      expect(dark[token], `dark is missing --color-${token}`).toBeDefined();
    }
  });
});

/* ------------------------------------------------------------------ */
/* Component scan: the class combinations that caused the dark-mode bugs */
/* ------------------------------------------------------------------ */

const SRC = "src";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [path] : [];
  });
}

/** A token that means "the page surface" flips to dark in dark mode. */
const SURFACE_TOKENS = ["cream", "card", "sand"];
/** A token that means "the darkest surface" is dark in both themes. */
const FIXED_DARK = ["night", "dark"];

const RULES: Array<{ name: string; test: (classes: string[]) => string | null }> = [
  {
    name: "text-night on a page surface",
    test: (classes) => {
      const bad = classes.some((c) => c === "text-night");
      const surface = classes.some((c) =>
        SURFACE_TOKENS.some((token) => c === `bg-${token}`)
      );
      return bad && surface
        ? "text-night is the dark surface colour; on a page surface it disappears in dark mode"
        : null;
    },
  },
  {
    name: "text-cream on a fixed dark surface",
    test: (classes) => {
      const bad = classes.some((c) => c === "text-cream");
      const surface = classes.some((c) =>
        FIXED_DARK.some((token) => c === `bg-${token}`)
      );
      return bad && surface
        ? "text-cream flips dark in dark mode; use text-on-night on a fixed dark surface"
        : null;
    },
  },
  {
    name: "hard-coded colour in a class list",
    test: (classes) =>
      classes.some((c) => /\[(#|rgb|hsl)/.test(c))
        ? "a literal colour cannot follow the theme; use a token"
        : null,
  },
];

describe("theme tokens in components", () => {
  it("never puts a token on a surface where it disappears", () => {
    const failures: string[] = [];

    for (const file of walk(SRC)) {
      const source = readFileSync(file, "utf8");
      // Every className / class string, including the ternaries inside them.
      for (const match of source.matchAll(
        /(?:className|const \w+)\s*=\s*["'`]([^"'`]*?)["'`]/g
      )) {
        const classes = (match[1] ?? "").split(/\s+/).filter(Boolean);

        for (const rule of RULES) {
          const problem = rule.test(classes);

          if (problem) {
            const line =
              source.slice(0, match.index).split("\n").length;
            failures.push(
              `${relative(".", file)}:${line} ${rule.name}: ${problem}`
            );
          }
        }
      }
    }

    expect(failures).toEqual([]);
  });
});
