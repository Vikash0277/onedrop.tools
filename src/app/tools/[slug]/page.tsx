import { notFound, permanentRedirect } from "next/navigation";
import { TOOLS, getToolBySlug } from "@/config/tools";

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export default async function LegacyToolRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    notFound();
  }
  permanentRedirect(`/${tool.slug}`);
}
