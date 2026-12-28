import { createFileRoute } from "@tanstack/react-router";
import Portfolio from "@/pages/platform/Portfolio";

export const Route = createFileRoute("/app/bundle-builder")({
  head: () => ({
    meta: [
      { title: 'Portfolio - DHC Market' },
      { name: "description", content: 'Your holdings, the projects you are tracking and private bundles of developer-stated figures.' },
      { property: "og:title", content: 'Portfolio - DHC Market' },
      { property: "og:description", content: 'Your holdings, the projects you are tracking and private bundles of developer-stated figures.' },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <Portfolio />,
});
