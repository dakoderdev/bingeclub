import type { ActionResult } from "./actions";

export type FailReason = Extract<ActionResult, { ok: false }>["reason"];

/** Calls a server function and turns a dropped connection or crash into a normal failure. */
export async function run(action: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await action();
  } catch (error) {
    console.error(error);
    return { ok: false, reason: "failed" };
  }
}
