import { createFileRoute, redirect } from "@tanstack/react-router";
export const Route = createFileRoute("/app/portfolio")({
  beforeLoad: () => { throw redirect({ href: "/app/bundle-builder", replace: true }); },
  component: () => null,
});
