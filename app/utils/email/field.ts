/** One property of a value whose shape isn't known, or undefined when it isn't there. */
export function field(value: unknown, name: string): unknown {
  return typeof value === "object" && value !== null ? new Map<string, unknown>(Object.entries(value)).get(name) : undefined;
}
