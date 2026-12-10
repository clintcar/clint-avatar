import { PUBHEALTH_AVATARS } from "../../lib/pubhealthAvatars";
import { FACULTY_FORUM_AVATARS } from "../../lib/facultyForumAvatars";
import { API_KEY, API_URL } from "../secrets";

export async function GET(request: Request) {
  const avatarId = new URL(request.url).searchParams.get("avatar_id");
  if (![...PUBHEALTH_AVATARS, ...FACULTY_FORUM_AVATARS].some((avatar) => avatar.avatarId === avatarId)) {
    return new Response("Unknown avatar", { status: 404 });
  }

  try {
    const response = await fetch(
      `${API_URL}/v1/avatars/${encodeURIComponent(avatarId!)}`,
      {
        headers: { "X-API-KEY": API_KEY },
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok) {
      return new Response("Avatar preview unavailable", { status: 502 });
    }
    const avatar = await response.json();
    const previewUrl = avatar.data?.preview_url;
    if (typeof previewUrl !== "string" || new URL(previewUrl).protocol !== "https:") {
      return new Response("Avatar preview unavailable", { status: 502 });
    }
    if (new URL(request.url).searchParams.get("format") === "image") {
      const url = new URL(previewUrl);
      const allowed = ["heygen.ai", "heygen.com", "liveavatar.com"].some(domain => url.hostname === domain || url.hostname.endsWith("." + domain));
      if (!allowed || url.username || url.password || url.port) return new Response("Avatar image host unavailable", { status: 502 });
      const image = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } });
      const type = image.headers.get("content-type")?.split(";")[0] ?? "";
      if (!image.ok || !["image/jpeg","image/png","image/webp","image/gif","image/avif"].includes(type) || Number(image.headers.get("content-length") || 0) > 5_000_000) return new Response("Avatar image unavailable", { status: 502 });
      const bytes = await image.arrayBuffer();
      if (bytes.byteLength > 5_000_000) return new Response("Avatar image too large", { status: 502 });
      return new Response(bytes, { headers: { "Content-Type": type, "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" } });
    }
    return new Response(null, {
      status: 307,
      headers: {
        Location: previewUrl,
        "Cache-Control": "public, max-age=300, s-maxage=3600",
      },
    });
  } catch {
    return new Response("Avatar preview unavailable", { status: 502 });
  }
}
