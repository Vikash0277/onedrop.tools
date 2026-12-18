import type { Metadata } from "next";
import { ToolCollectionPage } from "@/components/shell/ToolCollectionPage";

export const metadata: Metadata = {
  title: "Recent Tools",
  description: "Tools you recently opened in tooldrop, stored locally.",
  alternates: {
    canonical: "/recent",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function RecentPage() {
  return <ToolCollectionPage mode="recent" />;
}
