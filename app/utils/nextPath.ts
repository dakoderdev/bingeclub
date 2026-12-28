/** Where to go after signing in: a page of this site, or home. Anything else could send people to another site. */
export function readNextPath(value: unknown) {
  return typeof value === "string" && /^\/(?![/\\])[\w\-/?=&%]*$/.test(value) ? value : "/";
}

/** Adds the way back to a sign-in address. */
export const withNext = (path: string, next: string) => (next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`);
