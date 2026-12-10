import "server-only";
import { randomUUID } from "node:crypto";
import { FACULTY_FORUM_ALL } from "./facultyForumAvatars";

const PREFIX = "faculty-forum/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const config = () => {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  // The read/write token embeds the store ID. Never send either credential to browsers.
  const storeId = token?.match(/^vercel_blob_rw_([^_]+)_/)?.[1];
  if (!token || !storeId) throw Error("Private session index is not configured.");
  return { token, storeId };
};
export const dataEnabled = () => (process.env.FACULTY_FORUM_DATA_PASSWORD?.length ?? 0) >= 6;
function valid(scenarioId: string, sessionId: string) {
  if (!FACULTY_FORUM_ALL.some(a => a.id === scenarioId) || !UUID.test(sessionId)) throw Error("Invalid Faculty Forum session.");
}
async function blobApi(params: URLSearchParams, init: RequestInit = {}) {
  const { token, storeId } = config();
  const response = await fetch("https://vercel.com/api/blob/?" + params, {
    ...init, redirect: "error", cache: "no-store", signal: AbortSignal.timeout(8000),
    headers: { Authorization: "Bearer " + token, "x-api-version": "13", "x-vercel-blob-store-id": storeId, "x-api-blob-request-id": storeId + ":" + randomUUID(), "x-api-blob-request-attempt": "0", ...init.headers }
  });
  if (!response.ok) throw Error("Private session index request failed (" + response.status + ").");
  return response.json();
}
async function write(pathname: string, value: unknown) {
  return blobApi(new URLSearchParams({ pathname }), {
    method: "PUT", body: JSON.stringify(value),
    headers: { "x-vercel-blob-access": "private", "x-content-type": "application/json", "x-add-random-suffix": "0", "x-allow-overwrite": "1", "x-cache-control-max-age": "60" }
  });
}
export async function recordForumSession(scenarioId: string, sessionId: string, createdAt = new Date().toISOString(), ended = false) {
  if (!dataEnabled()) return;
  valid(scenarioId, sessionId);
  if (!Number.isFinite(Date.parse(createdAt))) throw Error("Invalid session timestamp.");
  const pathname = PREFIX + "sessions/" + createdAt.slice(0,10) + "/" + scenarioId + "/" + sessionId + ".json";
  const value = { scenarioId, sessionId, createdAt, ...(ended ? { endedAt: new Date().toISOString() } : {}) };
  // A repeated PUT uses the same pathname and cannot create duplicate records.
  try { await write(pathname,value); }
  catch { await write(pathname,value); }
  console.info(ended ? "Faculty Forum session end index confirmed." : "Faculty Forum session index registered.");
}
export async function recordForumAssessment(scenarioId: string, sessionId: string, assessmentId: string, report: unknown) {
  if (!dataEnabled()) return;
  valid(scenarioId, sessionId);
  if (!UUID.test(assessmentId)) throw Error("Invalid assessment ID.");
  await write(PREFIX + "assessments/" + scenarioId + "/" + sessionId + "/" + assessmentId + ".json", report);
}
export async function recordForumTranscript(scenarioId:string,sessionId:string,record:unknown) {
  if(!dataEnabled())throw Error("Faculty Forum archive is disabled.");
  valid(scenarioId,sessionId);
  await write(PREFIX+"transcripts/"+scenarioId+"/"+sessionId+".json",record);
}
export async function recordForumArchiveAttempt(scenarioId:string,sessionId:string) {
  if(!dataEnabled())return;
  valid(scenarioId,sessionId);
  await write(PREFIX+"archive-attempts/"+scenarioId+"/"+sessionId+".json",{attemptedAt:new Date().toISOString()});
}
export type BlobItem = { pathname: string; url: string; uploadedAt: string };
export async function listIndex(prefix: string) {
  const result: BlobItem[] = [];
  let cursor: string | undefined;
  do {
    const params = new URLSearchParams({ prefix: PREFIX + prefix, limit: "1000" });
    if (cursor) params.set("cursor", cursor);
    const page = await blobApi(params);
    if (!Array.isArray(page.blobs)) throw Error("Invalid index response.");
    result.push(...page.blobs);
    if (page.hasMore && (!page.cursor || page.cursor === cursor)) throw Error("Index pagination failed.");
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return result;
}
export async function readIndex(item: BlobItem) {
  const { token, storeId } = config();
  const url = new URL(item.url);
  if (url.protocol !== "https:" || url.hostname !== storeId.toLowerCase() + ".private.blob.vercel-storage.com" || !item.pathname.startsWith(PREFIX)) throw Error("Invalid private file URL.");
  const response = await fetch(url, { headers: { Authorization: "Bearer " + token }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw Error("Private index file unavailable.");
  return response.json();
}
export function parseSession(item: BlobItem) {
  const m = /^faculty-forum\/sessions\/(\d{4}-\d{2}-\d{2})\/([^/]+)\/([^/]+)\.json$/.exec(item.pathname);
  if (!m || !UUID.test(m[3]!)) return null;
  const scenario = FACULTY_FORUM_ALL.find(a => a.id === m[2]);
  if (!scenario) return null;
  return { date:m[1]!, indexUpdatedAt:item.uploadedAt, scenario, sessionId:m[3]!, modality:scenario.id.endsWith("-voice-only") ? "VOI" : "Live Avatar" };
}
