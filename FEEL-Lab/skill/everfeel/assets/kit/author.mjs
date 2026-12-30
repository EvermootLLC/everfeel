// kit/response.mjs
function normalizeResponse(input) {
  const invalid = (field) => {
    throw Error("Invalid response." + field);
  };
  const numeric = (v, min, max, integer2) => Number.isFinite(v) && v >= min && v <= max && (!integer2 || Number.isInteger(v));
  if (!input || Array.isArray(input) || typeof input !== "object") invalid("settings");
  const out = {};
  for (const [name, value] of Object.entries(input)) {
    switch (name) {
      case "channel":
      case "wait":
        if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(value)) invalid(name);
        break;
      case "threshold":
      case "ceiling":
        if (!numeric(value, 0, 1)) invalid(name);
        break;
      case "range":
        if (!numeric(value, 0, 1e5)) invalid(name);
        break;
      case "priority":
      case "repeat":
      case "gap":
      case "cooldown":
      case "timeout":
        if (!numeric(value, name === "timeout" ? 1 : 0, name === "priority" ? 100 : name === "repeat" ? 32 : 6e4, true)) invalid(name);
        break;
      case "curve":
        if (!["linear", "ease-in", "ease-out", "smooth"].includes(value)) invalid(name);
        break;
      case "reverse":
        if (typeof value !== "boolean") invalid(name);
        break;
      case "spring": {
        if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((k) => !["frequency", "damping", "limit"].includes(k))) invalid(name);
        const { frequency = 4, damping = 0.55, limit = 1 } = value;
        if (!numeric(frequency, 0.1, 30) || !numeric(damping, 0, 2) || !numeric(limit, 0.01, 5)) invalid(name);
        out.spring = { frequency, damping, limit };
        continue;
      }
      default:
        invalid(name);
    }
    out[name] = value;
  }
  return out;
}

// kit/author.mjs
import { catalog, easings } from "./catalog.mjs";
import { inspectGame, generateAdapters, resolveGame, profileFor, gameKeys } from "./game-profile.mjs";
var byKey = new Map(catalog.map((e) => [e.key, e]));
function check(ok, message) {
  if (!ok) throw new Error(message);
}
function fields(obj, allowed) {
  check(obj && typeof obj === "object" && !Array.isArray(obj), "Expected a JSON object");
  for (const key of Object.keys(obj)) check(allowed.includes(key), "Unknown field " + key);
}
function integer(value, min, max, label) {
  check(Number.isInteger(value) && value >= min && value <= max, label + " must be an integer from " + min + " to " + max);
  return value;
}
function describe(effect) {
  const item = Number.isInteger(effect) ? catalog[effect - 1] : byKey.get(effect);
  check(item, "Unknown effect " + String(effect) + " \xB7 search for its key or use an integer ID");
  return item;
}
function search(query = "", direct = false) {
  check(typeof query === "string", "Expected a search string");
  const terms = query.toLowerCase().trim().split(/\s+/);
  return catalog.filter((e) => {
    if (direct && e.mode === "game") return false;
    const hay = [e.id, e.key, e.category, e.description, e.name, e.mode, e.parameter].join(" ").toLowerCase();
    return terms.every((term) => hay.includes(term));
  }).map(({ id, key, category, mode }) => ({ id, key, category, mode }));
}
function normalize(input, recipe) {
  fields(input, recipe ? ["name", "clips", "length"] : ["format", "version", "name", "length", "clips"]);
  if (!recipe) check(input.format === "EverFeel" && input.version === 1, "Expected an EverFeel version 1 preset");
  check(typeof input.name === "string" && input.name.trim() && input.name.length <= 64, "Use a name with 1\u201364 characters");
  check(Array.isArray(input.clips) && input.clips.length <= 512, "Expected an array of up to 512 clips");
  const length = recipe && input.length === void 0 ? void 0 : integer(input.length, 1, 6e5, "length in ms");
  const clips = input.clips.map((c, i) => {
    try {
      fields(c, recipe ? ["effect", "at", "duration", "value", "ease", "muted", "text", "response"] : ["id", "start", "duration", "value", "ease", "muted", "text", "response"]);
      if (!recipe) integer(c.id, 1, catalog.length, "id");
      const e = describe(recipe ? c.effect : c.id);
      const start = integer(recipe ? c.at === void 0 ? 0 : c.at : c.start, 0, 599999, "start in ms");
      const duration = integer(recipe && c.duration === void 0 ? e.duration : c.duration, 1, 6e5, "duration in ms");
      check(start + duration <= (length ?? 6e5), "Clip ends at " + (start + duration) + " ms, after the sequence ends");
      let value = recipe && c.value === void 0 ? e.default : c.value;
      if (recipe && e.choices && typeof value === "string") {
        value = e.choices.indexOf(value);
        check(value !== -1, "Choose " + e.choices.join(" / "));
      }
      integer(value, e.min, e.max, e.key + " " + e.parameter);
      const ease = recipe && c.ease === void 0 ? "Linear" : c.ease, muted = recipe && c.muted === void 0 ? false : c.muted;
      check(easings.includes(ease) && (!e.linearOnly || ease === "Linear"), e.key + " accepts " + (e.linearOnly ? "Linear" : easings.join(" / ")));
      check(typeof muted === "boolean", "muted must be a boolean");
      const out = { id: e.id, start, duration, value, ease, muted };
      if (c.response !== void 0) out.response = normalizeResponse(c.response);
      if (c.text !== void 0) {
        check(e.text && typeof c.text === "string" && c.text.length <= 48, "Text is unavailable or exceeds 48 characters");
        out.text = c.text;
      }
      return out;
    } catch (err) {
      throw new Error("Clip " + (i + 1) + " \xB7 " + err.message);
    }
  });
  return { format: "EverFeel", version: 1, name: input.name.trim(), length: length ?? Math.max(1, ...clips.map((c) => c.start + c.duration)), clips };
}
var compile = (recipe) => normalize(recipe, true);
var validate = (preset) => normalize(preset, false);
function requirements(preset) {
  const modes = {};
  for (const c of validate(preset).clips) {
    if (c.muted) continue;
    const { key, mode } = describe(c.id);
    const list = modes[mode] ??= [];
    if (!list.includes(key)) list.push(key);
  }
  return modes;
}
export {
  catalog,
  compile,
  describe,
  easings,
  gameKeys,
  generateAdapters,
  inspectGame,
  profileFor,
  requirements,
  resolveGame,
  search,
  validate
};
