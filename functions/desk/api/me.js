import { json } from '../../_lib/util.js';
export const onRequestGet = ({ data }) => json({ ok: true, email: data.email });
