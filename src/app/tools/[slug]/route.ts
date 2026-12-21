import { getToolBySlug } from "@/config/tools";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

function permanentRedirectResponse(
  request: Request,
  slug: string
): Response {
  const tool = getToolBySlug(slug);
  if (!tool) {
    return new Response("Not Found", { status: 404 });
  }

  const requestUrl = new URL(request.url);
  const target = new URL(`/${tool.slug}`, requestUrl);
  target.search = requestUrl.search;
  return Response.redirect(target, 301);
}

export async function GET(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  return permanentRedirectResponse(request, slug);
}

export async function HEAD(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  return permanentRedirectResponse(request, slug);
}
