import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { disclosedProject, findTeaser, resolveCaller, SIGN_IN_TEXT } from "../disclosure";

export default defineTool({
  name: "add_to_watchlist",
  title: "Add project to my watchlist",
  description: "Save a listed project for the resolved user. Does not express interest or request data-room access.",
  inputSchema: { publicRef: z.string().trim().uuid().describe("Opaque project reference (publicRef) to save, as returned by search_opportunities.") },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ publicRef }, ctx) => {
    const caller = await resolveCaller(ctx);
    if (!caller.user) return { content: [{ type: "text", text: SIGN_IN_TEXT }], structuredContent: { saved: false } };
    const teaser = await findTeaser(caller, publicRef);
    const result = await disclosedProject(caller, teaser);
    const { error } = await caller.client.from("watchlist_item")
      .upsert({ user_id: caller.user.id, project_id: teaser.id }, { onConflict: "user_id,project_id" });
    if (error) throw new ToolError("Unable to save listing.");
    return { content: [{ type: "text", text: "Listing saved to your watchlist." }],
      structuredContent: { saved: true, ...result } };
  },
});
