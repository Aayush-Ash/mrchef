/** Pulls a JSON object out of model text: strips code fences, <think> blocks and chatter around the object. */
export function extractJson(text: string): unknown {
  let s = String(text ?? '').trim();
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  try {
    return JSON.parse(s);
  } catch {
    const start = s.indexOf('{');
    const end = s.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(s.slice(start, end + 1));
    }
    throw new SyntaxError('The model did not return JSON.');
  }
}
