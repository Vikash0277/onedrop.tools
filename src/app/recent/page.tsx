import type { Metadata } from "next";
import { ToolCollectionPage } from "@/components/shell/ToolCollectionPage";

export const metadata: Metadata = {
  title: "Recent Tools — OneDrop",
  description: "Tools you recently opened in OneDrop, stored locally.",
};

export default function RecentPage() {
  return <ToolCollectionPage mode="recent" />;
}
