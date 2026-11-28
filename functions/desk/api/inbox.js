import { json, listItems } from '../../_lib/util.js';
export async function onRequestGet({ env }) { return json({ ok: true, inbox: await listItems(env.DB, 'inbox') }); }
