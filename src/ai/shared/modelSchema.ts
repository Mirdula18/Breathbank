// Gemini's constrained decoding refuses schemas with many size and pattern limits
// ("too many states for serving"). The model gets the structure, required fields and enums;
// the Zod schema still enforces every limit on the answer (AI_DESIGN §4).
// Our schemas have no properties named like these keywords, so a plain key filter is safe.
const DROPPED_KEYWORDS = new Set([
  '$schema',
  'maxItems',
  'minItems',
  'maxLength',
  'minLength',
  'pattern',
]);

/** A copy of a JSON Schema without size and pattern limits, for Gemini's responseJsonSchema. */
export const forModel = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(forModel);
  if (typeof node !== 'object' || node === null) return node;
  return Object.fromEntries(
    Object.entries(node)
      .filter(([key]) => !DROPPED_KEYWORDS.has(key))
      .map(([key, value]) => [key, forModel(value)]),
  );
};
