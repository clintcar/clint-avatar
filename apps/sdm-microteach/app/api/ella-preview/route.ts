import { API_URL } from "../secrets";

const PREVIEW_AVATAR_ID = "5bc90b6e-3fd0-4c33-8e55-22a4a9199016";

export async function GET() {
  const key = process.env.LIVEAVATAR_API_KEY;
  if (!key) return new Response(null, { status: 503 });
  try {
    const response = await fetch(`${API_URL}/v1/avatars/${PREVIEW_AVATAR_ID}`, {
      headers: { "X-API-KEY": key, Accept: "application/json" },
      next: { revalidate: 3600 }
    });
    if (!response.ok) return new Response(null, { status: 502 });
    const result = await response.json();
    const preview = result?.data?.preview_url;
    if (typeof preview !== "string") return new Response(null, { status: 404 });
    const url = new URL(preview);
    if (url.protocol !== "https:") return new Response(null, { status: 502 });
    return new Response(null, { status: 302, headers: { Location: url.href, "Cache-Control": "public, max-age=300" } });
  } catch {
    return new Response(null, { status: 502 });
  }
}
