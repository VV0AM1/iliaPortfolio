/** The rules of the contact letter. The form and the server both use this file, so they always agree. */
export const KINDS = ['A website', 'An online shop', '3D or motion', 'A job'] as const;
export const MAX = { name: 80, email: 254, message: 4000 } as const;

export type Letter = { name: string; email: string; message: string; kind: string };
export type Errors = Partial<Record<keyof Letter, string>>;

const PART = String.raw`[^\s@<>()[\]\\,;:"]+`;
const EMAIL = new RegExp(`^${PART}@${PART}\\.${PART}$`);
/** Line breaks, control characters and marks that reverse the reading direction. None belong in a mail header. */
const HIDDEN = /[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]+/gu;

const text = (v: unknown) => (typeof v === 'string' ? v : '');
export const oneLine = (v: unknown) => text(v).replace(HIDDEN, ' ').replace(/ {2,}/g, ' ').trim();
const manyLines = (v: unknown) => text(v).replace(/\r\n?|[\u2028\u2029]/g, '\n').replace(/[^\P{Cc}\n\t]/gu, '').trim();

export function readLetter(input: unknown): { letter: Letter; errors: Errors } {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const letter: Letter = { name: oneLine(o.name), email: text(o.email).trim(), message: manyLines(o.message), kind: (KINDS as readonly string[]).includes(text(o.kind)) ? text(o.kind) : '' };
  const errors: Errors = {};
  if (letter.message.length < 10) errors.message = 'Write a sentence or two, so I know what you need.';
  else if (letter.message.length > MAX.message) errors.message = `That is over ${MAX.message} characters. Please shorten it a little.`;
  if (!letter.name) errors.name = 'What should I call you?';
  else if (letter.name.length > MAX.name) errors.name = `Please keep the name under ${MAX.name} characters.`;
  if (!letter.email) errors.email = 'I need an address to reply to.';
  else if (letter.email.length > MAX.email || !EMAIL.test(letter.email)) errors.email = 'This address does not look complete. Example: name@company.com';
  return { letter, errors };
}
