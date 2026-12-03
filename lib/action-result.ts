export type ActionResult<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; error: string }

export function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

export function firstIssue(error: { issues: { message: string }[] }): { ok: false; error: string } {
  return fail(error.issues[0]?.message ?? "Invalid input")
}
