import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { disclosedProject, findTeaser, resolveCaller, SIGN_IN_TEXT } from "../disclosure";

export default defineTool({
  name: "get_project",
  title: "Get project profile",
  description: "Return a teaser for signed-in members; project information and identity only once the developer accepts your request. Figures are developer-stated and unverified.",
  inputSchema: { publicRef: z.string().trim().uuid().describe("Opaque project reference (publicRef), as returned by search_opportunities.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ publicRef }, ctx) => {
    const caller = await resolveCaller(ctx);
    if (!caller.user) return { content: [{ type: "text", text: SIGN_IN_TEXT }], structuredContent: {} };
    const result = await disclosedProject(caller, await findTeaser(caller, publicRef));
    return { content: [{ type: "text", text: result.project.teaserTitle ?? "Project listing" }],
      structuredContent: result };
  },
});
