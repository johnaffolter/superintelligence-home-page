import { z } from "zod";
import { readBoundedFields, safeReturnPath } from "./guards";

const INTERACTION_BODY_MAX_BYTES = 8_192;
const saveIntent = z.enum(["add", "remove"]);

export async function readInteractionRequest(request: Request, kind: "vote" | "save") {
  const claims = ["userId", "user_id"];
  const query = new URL(request.url).searchParams;
  const forbidden = { ok: false, status: 403, message: "You can only change your own votes and saves. Do not supply a user ID." } as const;
  if (claims.some((name) => query.has(name))) return forbidden;

  if (kind === "vote" && !request.body && !request.headers.has("content-type")) {
    return { ok: true, kind, returnTo: "/", desiredActive: undefined } as const;
  }
  const fields = await readBoundedFields(request, INTERACTION_BODY_MAX_BYTES);
  if (!fields.ok) return fields;
  if (claims.some((name) => fields.getAll(name).length > 0)) return forbidden;

  const invalid = { ok: false, status: 400, message: `Invalid ${kind} request.` } as const;
  const activeField = kind === "save" ? "intent" : "voted";
  if ([...fields.names].some((name) => name !== activeField && name !== "returnTo")) return invalid;
  const returns = fields.getAll("returnTo");
  const [rawReturn] = returns;
  if (returns.length > 1 || (returns.length === 1 && typeof rawReturn !== "string")) return invalid;
  const returnTo = safeReturnPath(typeof rawReturn === "string" ? rawReturn : undefined);

  if (kind === "save") {
    const intents = fields.getAll(activeField);
    const intent = saveIntent.safeParse(intents[0]);
    if (intents.length !== 1 || !intent.success) return invalid;
    return { ok: true, kind, returnTo, desiredActive: intent.data === "add" } as const;
  }

  const votes = fields.getAll(activeField);
  if (votes.length === 0) return { ok: true, kind, returnTo, desiredActive: undefined } as const;
  const voted = fields.encoding === "form"
    ? z.enum(["true", "false"]).transform((value) => value === "true").safeParse(votes[0])
    : z.boolean().safeParse(votes[0]);
  if (votes.length !== 1 || !voted.success) return invalid;
  return { ok: true, kind, returnTo, desiredActive: voted.data } as const;
}
