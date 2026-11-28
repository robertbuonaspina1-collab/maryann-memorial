export async function onRequestGet({ env, params }) {
  const o = await env.UPLOADS.getWithMetadata(String(params.id), { type: 'stream' });
  if (!o || !o.value) return new Response('Not found', { status: 404 });
  const m = o.metadata || {};
  return new Response(o.value, { headers: { 'Content-Type': m.type || 'application/octet-stream', 'Content-Disposition': 'inline; filename="' + String(m.name || 'file').replace(/["\\\r\n]/g, '') + '"', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
