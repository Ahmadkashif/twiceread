export const AUDIO = ["audio/mpeg", "audio/wav", "audio/vnd.wave", "audio/ogg", "audio/ogg; codecs=opus", "audio/opus", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/webm", "video/webm", "video/mp4", "video/quicktime"];
/** Sends a recording. Phones ask for it piece by piece, so parts are answered too. */
export function sound(req: Request, data: Uint8Array, type: string): Response {
  const head = { "content-type": type.replace("video/quicktime", "audio/mp4").replace(/^video\//, "audio/"), "accept-ranges": "bytes", "cache-control": "private, no-store", "x-content-type-options": "nosniff", "content-security-policy": "sandbox; default-src 'none'" };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? ""), size = data.length;
  if (!m || (!m[1] && !m[2])) return new Response(new Uint8Array(data), { headers: { ...head, "content-length": String(size) } });
  const from = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), to = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (from > to) return new Response(null, { status: 416, headers: { ...head, "content-range": `bytes */${size}` } });
  return new Response(new Uint8Array(data.subarray(from, to + 1)), { status: 206, headers: { ...head, "content-length": String(to - from + 1), "content-range": `bytes ${from}-${to}/${size}` } });
}
