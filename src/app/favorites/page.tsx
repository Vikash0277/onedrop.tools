import type { Metadata } from "next";
import { ToolCollectionPage } from "@/components/shell/ToolCollectionPage";

export const metadata: Metadata = {
  title: "Favorites — OneDrop",
  description: "Your pinned OneDrop tools saved locally in your browser.",
};

export default function FavoritesPage() {
  return <ToolCollectionPage mode="favorites" />;
}
