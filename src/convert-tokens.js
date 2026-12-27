import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TOKENS_PATH = path.join(__dirname, "design-tokens/tokens.json");
const FONT_SIZES_OUTPUT_PATH = path.join(__dirname, "styles/tokens/font-sizes.css");
const THEME_OUTPUT_PATH = path.join(__dirname, "styles/tokens/theme.css");

// Settings
const BASE_SIZE = 16; // px to rem
const MIN_VIEWPORT = 375;
const MAX_VIEWPORT = 1440;
const SCOPE = "vi"; // vi or vw depending on preference
const ALIAS_PATTERN = /^\{([^}]+)\}$/;

function round(val) {
  return parseFloat(val.toFixed(4)).toString();
}

/**
 * Safely gets a nested own property from an object based on a dot-separated path.
 * @param {object} obj The object to search.
 * @param {string} tokenPath The path to the value (e.g., 'color.base.black').
 * @returns {any}
 */
function get(obj, tokenPath) {
  let current = obj;
  for (const part of tokenPath.split(".")) {
    if (current === null || typeof current !== "object" || !Object.hasOwn(current, part)) {
      return undefined;
    }
    current = current[part];
  }
  return current;
}

/**
 * Resolves a token value, following chained `{path.to.token}` aliases and catching cycles.
 * @param {unknown} value The token value to resolve.
 * @param {object} rootTokens The unmodified root token object for lookups.
 * @param {Set<string>} seen Aliases already visited in this resolution chain.
 * @returns {unknown}
 */
function resolveValue(value, rootTokens, seen = new Set()) {
  if (typeof value !== "string") return value;
  const match = value.match(ALIAS_PATTERN);
  if (!match) return value;

  const aliasPath = match[1];
  if (seen.has(aliasPath)) {
    throw new Error(`Circular token alias detected: ${[...seen, aliasPath].join(" -> ")}`);
  }

  const target = get(rootTokens, aliasPath);
  if (target === undefined || typeof target !== "object" || target === null || !Object.hasOwn(target, "value")) {
    throw new Error(`Unresolved token alias: {${aliasPath}}`);
  }

  seen.add(aliasPath);
  return resolveValue(target.value, rootTokens, seen);
}

/**
 * Returns a copy of the token tree with all `{...}` aliases resolved.
 * @param {object} node The current token node.
 * @param {object} rootTokens The unmodified root token object for lookups.
 * @returns {object}
 */
function resolveAliases(node, rootTokens = node) {
  const resolved = {};
  for (const [key, entry] of Object.entries(node)) {
    if (entry !== null && typeof entry === "object" && !Array.isArray(entry)) {
      if (Object.hasOwn(entry, "value")) {
        resolved[key] = { ...entry, value: resolveValue(entry.value, rootTokens) };
      } else {
        resolved[key] = resolveAliases(entry, rootTokens);
      }
    } else {
      resolved[key] = entry;
    }
  }
  return resolved;
}

async function writeIfChanged(filePath, content, label) {
  try {
    const existing = await fs.readFile(filePath, "utf8");
    if (existing === content) {
      console.log(`⏭️ Unchanged ${label}: ${filePath}`);
      return;
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content);
  console.log(`✅ Generated ${label}: ${filePath}`);
}

async function generateFontTokens(tokens) {
  if (!Number.isFinite(BASE_SIZE) || BASE_SIZE <= 0) {
    throw new Error(`Invalid BASE_SIZE: ${BASE_SIZE}`);
  }
  if (!Number.isFinite(MIN_VIEWPORT) || !Number.isFinite(MAX_VIEWPORT) || MIN_VIEWPORT === MAX_VIEWPORT) {
    throw new Error(`Invalid viewport range: MIN_VIEWPORT=${MIN_VIEWPORT}, MAX_VIEWPORT=${MAX_VIEWPORT}`);
  }

  const fontSizes = tokens.size?.font || {};
  let output = `/* Auto-generated font size tokens. Do not edit. */\n\n:root {\n`;

  for (const [key, step] of Object.entries(fontSizes)) {
    const minPx = step?.min;
    const maxPx = step?.max;
    if (typeof minPx !== "number" || !Number.isFinite(minPx) || typeof maxPx !== "number" || !Number.isFinite(maxPx)) {
      throw new Error(`Invalid font size token "size.font.${key}": expected finite numeric min and max`);
    }

    const minRem = minPx / BASE_SIZE;
    const maxRem = maxPx / BASE_SIZE;

    if (minPx === maxPx) {
      output += `  --fs-${key}: ${round(minRem)}rem;\n`;
      continue;
    }

    const lowerRem = Math.min(minRem, maxRem);
    const upperRem = Math.max(minRem, maxRem);
    const slope = (maxPx - minPx) / (MAX_VIEWPORT - MIN_VIEWPORT);
    const slopeScoped = slope * 100;
    const interceptPx = minPx - slope * MIN_VIEWPORT;
    const interceptRem = interceptPx / BASE_SIZE;

    const clamp = `clamp(${round(lowerRem)}rem, ${round(interceptRem)}rem + ${round(
      slopeScoped
    )}${SCOPE}, ${round(upperRem)}rem)`;
    output += `  --fs-${key}: ${clamp};\n`;
  }
  output += `}\n`;

  await writeIfChanged(FONT_SIZES_OUTPUT_PATH, output, "font size tokens");
}

function formatThemeDeclarations(themeName, themeTokens) {
  let declarations = `  color-scheme: ${themeName};\n`;
  for (const [key, token] of Object.entries(themeTokens)) {
    if (typeof token?.value !== "string" || token.value.length === 0) {
      throw new Error(`Invalid color token "color.${themeName}.${key}": expected non-empty string value`);
    }
    declarations += `  --${key}: ${token.value};\n`;
  }
  return declarations;
}

async function generateThemeTokens(tokens) {
  const lightTheme = tokens.color?.light || {};
  const darkTheme = tokens.color?.dark || {};
  let output = `/* Auto-generated theme tokens. Do not edit. */\n\n`;

  output += `:root,\n[data-theme='light'] {\n`;
  output += formatThemeDeclarations("light", lightTheme);
  output += `}\n\n`;

  output += `[data-theme='dark'] {\n`;
  output += formatThemeDeclarations("dark", darkTheme);
  output += `}\n`;

  await writeIfChanged(THEME_OUTPUT_PATH, output, "theme tokens");
}

async function main() {
  const raw = await fs.readFile(TOKENS_PATH, "utf8");
  const json = JSON.parse(raw);
  const resolved = resolveAliases(json);

  await generateFontTokens(resolved);
  await generateThemeTokens(resolved);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
