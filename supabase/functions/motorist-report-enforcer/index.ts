// lets a logged-in motorist file a complaint about the enforcer who issued their citation, saved to enforcer_report for admin review
// optional evidence photos (max 3) are uploaded to the private "report-evidence" bucket

import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, verifyToken } from "./_shared/motorist.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TOKEN_SECRET = Deno.env.get("MOTORIST_TOKEN_SECRET")!;

const EVIDENCE_BUCKET = "report-evidence";
const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB each, after the portal shrinks them

const VALID_CATEGORIES = [
  "Unprofessional behavior",
  "Incorrect citation information",
  "Request for clarification",
  "Suspected improper conduct",
  "Other",
];

type PhotoIn = { data?: string; type?: string };

// checks the file's first bytes, so a renamed non-image file is rejected
function detectImage(bytes: Uint8Array): { ext: string; mime: string } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: "png", mime: "image/png" };
  }
  if (
    bytes.length > 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

function decodeBase64(b64: string): Uint8Array | null {
  try {
    const clean = b64.includes(",") ? b64.slice(b64.indexOf(",") + 1) : b64;
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("origin"));
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });

  if (req.method === "OPTIONS") return new Response(null, { headers });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: { token?: string; category?: string; description?: string; contact_info?: string; photos?: PhotoIn[] };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }

  const token = (body.token || "").trim();
  const payload = token ? await verifyToken(token, TOKEN_SECRET) : null;
  if (!payload) return json({ error: "Session expired. Please sign in again." }, 401);

  const category = (body.category || "").trim();
  const description = (body.description || "").trim();
  const contactInfo = (body.contact_info || "").trim();

  if (!VALID_CATEGORIES.includes(category)) return json({ error: "Select a valid report category." }, 400);
  if (description.length < 10) return json({ error: "Please provide a more detailed description." }, 400);

  // ---- validate evidence photos before touching the database ----
  const photosIn = Array.isArray(body.photos) ? body.photos : [];
  if (photosIn.length > MAX_PHOTOS) return json({ error: `You can attach up to ${MAX_PHOTOS} photos.` }, 400);

  const photos: { bytes: Uint8Array; ext: string; mime: string }[] = [];
  for (const p of photosIn) {
    const bytes = typeof p?.data === "string" ? decodeBase64(p.data) : null;
    if (!bytes || bytes.length === 0) return json({ error: "One of the photos could not be read." }, 400);
    if (bytes.length > MAX_PHOTO_BYTES) return json({ error: "Each photo must be 2 MB or smaller." }, 400);
    const kind = detectImage(bytes);
    if (!kind) return json({ error: "Photos must be JPG, PNG or WebP images." }, 400);
    photos.push({ bytes, ...kind });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  const { data: citation, error: citationError } = await supabase
    .from("citation")
    .select("citation_id, enforcer_id")
    .eq("citation_id", payload.cid)
    .maybeSingle();

  if (citationError || !citation) return json({ error: "Citation not found." }, 404);

  // ---- upload photos first, under the report's own id ----
  const reportId = crypto.randomUUID();
  const paths: string[] = [];
  for (let i = 0; i < photos.length; i++) {
    const path = `${reportId}/photo-${i + 1}.${photos[i].ext}`;
    const { error: upErr } = await supabase.storage
      .from(EVIDENCE_BUCKET)
      .upload(path, photos[i].bytes, { contentType: photos[i].mime, upsert: false });
    if (upErr) {
      if (paths.length) await supabase.storage.from(EVIDENCE_BUCKET).remove(paths);
      console.error("EVIDENCE UPLOAD ERROR:", upErr.message);
      return json({ error: "Could not upload the photos. Please try again." }, 500);
    }
    paths.push(path);
  }

  const { error: insertError } = await supabase.from("enforcer_report").insert({
    report_id: reportId,
    citation_id: citation.citation_id,
    enforcer_id: citation.enforcer_id,
    category,
    description,
    contact_info: contactInfo || null,
    evidence_photos: paths,
  });

  if (insertError) {
    // don't leave orphaned photos behind if the report itself wasn't saved
    if (paths.length) await supabase.storage.from(EVIDENCE_BUCKET).remove(paths);
    return json({ error: "Could not submit report. Please try again." }, 500);
  }

  return json({ ok: true, photos: paths.length });
});
