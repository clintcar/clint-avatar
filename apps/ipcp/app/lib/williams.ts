import "server-only";
import { API_URL } from "../api/secrets";

type Entry = { id: string; name: string; status?: string; is_expired?: boolean };

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const names = new Set(["dr sherly williams", "doctor sherly williams", "sherly williams", "dr williams", "dr sherly williams ipcp", "ipcp dr williams", "ipcp dr sherly williams"]);

async function resolveId(resource: "avatars" | "contexts", override: string | undefined, key: string) {
  if (override) return override;
  const matches: Entry[] = [];
  for (let page = 1; page <= 10; page++) {
    const response = await fetch(`${API_URL}/v1/${resource}?page=${page}&page_size=100`, {
      headers: { "X-API-KEY": key },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 300 },
    });
    if (!response.ok) throw Error("LiveAvatar could not look up the Dr. Williams profile.");
    const { data } = await response.json() as { data: { results: Entry[]; next: string | null } };
    matches.push(...data.results.filter((entry) =>
      names.has(normalize(entry.name)) &&
      (resource === "contexts" || (entry.status === "ACTIVE" && !entry.is_expired)),
    ));
    if (!data.next) break;
    if (page === 10) throw Error("Configure the Dr. Williams SDK IDs for this LiveAvatar account.");
  }
  if (matches.length !== 1) throw Error(
    resource === "avatars"
      ? "Set IPCP_WILLIAMS_AVATAR_ID to the Dr. Williams SDK avatar ID."
      : "Set IPCP_WILLIAMS_CONTEXT_ID to the Dr. Williams SDK context ID.",
  );
  return matches[0]!.id;
}

export async function getWilliamsAvatarId() {
  const key = process.env.LIVEAVATAR_API_KEY;
  if (!key) throw Error("This preview needs a LiveAvatar API key before a conversation can start.");
  return resolveId("avatars", process.env.IPCP_WILLIAMS_AVATAR_ID, key);
}

export async function getWilliamsSessionConfig() {
  const key = process.env.LIVEAVATAR_API_KEY;
  if (!key) throw Error("This preview needs a LiveAvatar API key before a conversation can start.");
  const [avatarId, contextId] = await Promise.all([
    getWilliamsAvatarId(),
    resolveId("contexts", process.env.IPCP_WILLIAMS_CONTEXT_ID, key),
  ]);
  return { avatarId, contextId, key };
}

const clinicianIds: Record<string, {avatarId:string;contextId:string}> = {
 "ariel-sbar": {avatarId:"59bd47d1-3053-4e3d-903f-4108eb302d9a",contextId:"bd0da14c-74a9-4015-b530-ab94fb274758"},
 "sam-sbar": {avatarId:"a4991f42-d211-4581-9631-639f7fe7c635",contextId:"0ccc18c9-e007-4173-b54c-bd46c8cab434"}
};
export async function getClinicianSessionConfig(scenarioId:string) {
 if (scenarioId === "williams-sbar") return getWilliamsSessionConfig();
 const config = clinicianIds[scenarioId];
 const key = process.env.LIVEAVATAR_API_KEY;
 if (!config || !key) throw Error("Invalid scenario or missing LiveAvatar API key.");
 return {...config,key};
}
export async function getClinicianAvatarId(scenarioId:string) {
 if (scenarioId === "williams-sbar") return getWilliamsAvatarId();
 return (await getClinicianSessionConfig(scenarioId)).avatarId;
}
