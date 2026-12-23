import list from './work.json';

export type Work = { slug: string; name: string; tag: string; kind: string; line: string; built: string[]; hard?: string; url: string; colour: string };
export const WORK = list as Work[];
