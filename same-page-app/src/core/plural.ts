// One counted noun, written out. Shared so no surface has to fall back on "page(s)", which reads like a form and not like a sentence.
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
