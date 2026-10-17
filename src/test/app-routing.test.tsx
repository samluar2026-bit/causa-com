import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { ownsMediaPath } from "@/lib/guest-access";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("opens chat without the authenticated layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/chat/70b7050c-1ef1-4760-934c-187514784232");
    expect(matches.at(-1)?.routeId).toBe("/chat/$threadId");
    expect(matches.some(match => match.routeId.includes("_authenticated"))).toBe(false);
  });
  it("keeps visitor media private", () => {
    expect(ownsMediaPath("visitor-a", "visitor-a/files/test.pdf")).toBe(true);
    expect(ownsMediaPath("visitor-a", "visitor-b/files/test.pdf")).toBe(false);
    expect(ownsMediaPath("visitor-a", "visitor-a/../visitor-b/test.pdf")).toBe(false);
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
