import { parseCriteria } from "./meal-proposals.ts";
import type { Criteria, Proposal } from "./meal-proposals.ts";

export async function handleMealProposalRequest(
  request: Request,
  authenticated: boolean,
  generate: (criteria: Criteria) => Promise<Proposal[]>,
): Promise<Response> {
  if (!authenticated) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "validation_error" }, { status: 400 });
  let criteria: Criteria;
  try {
    criteria = parseCriteria(await request.formData());
  } catch {
    return Response.json({ error: "validation_error" }, { status: 400 });
  }
  try {
    return Response.json({ proposals: await generate(criteria) });
  } catch {
    return Response.json({ error: "service_unavailable" }, { status: 503 });
  }
}
