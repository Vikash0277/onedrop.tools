import type { Metadata } from "next";
import { ToolCollectionPage } from "@/components/shell/ToolCollectionPage";

export const metadata: Metadata = {
  title: "Favorites",
  description: "Your pinned tooldrop tools saved locally in your browser.",
  alternates: {
    canonical: "/favorites",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function FavoritesPage() {
  return <ToolCollectionPage mode="favorites" />;
}
