// 사용자의 PC가 키움에서 받은 그날 3시 30분 종가를 보내는 주소 /api/pc (cf-77)
// - 앱 로그인과 따로, 전용 열쇠(비밀값 PC_KEY)로만 열린다. 이 열쇠로 할 수 있는 것은 둘뿐: 받아야 할 종목 번호 묻기, 오늘 종가 넣기
// - 키움 「오픈 API 서비스 이용약관」 제5조 3항: 시세는 본인이 쓰는 프로그램에만, 제3자 제공 금지 → 로그인한 화면의 「지금」 칸에만 보이고, 하루치만 덮어써 둔다. /api/health 에는 개수만
import { pcCodes, pcSave } from "./stock.js";

const hm = d => d.getUTCHours() * 60 + d.getUTCMinutes();
export async function handlePc(request, env, sameText, now = Date.now()) {
  const out = (o, status = 200) => ({ o, status });
  const key = String(env.PC_KEY || "").trim(); if (key.length < 24) return out({ ok: false, error: "PC_KEY 비밀값이 아직 없거나 너무 짧아요" }, 503);
  const m = (request.headers.get("Authorization") || "").match(/^Bearer (\S+)$/); if (!m || !(await sameText(m[1], key))) return out({ ok: false, error: "열쇠가 맞지 않아요" }, 401);
  if (request.method !== "POST") return out({ ok: false, error: "POST 만 받아요" }, 405);
  const t = await request.text(); if (t.length > 20000) return out({ ok: false, error: "너무 길어요" }, 413);
  let b; try { b = JSON.parse(t); } catch { return out({ ok: false, error: "JSON 이 아니에요" }, 400); }
  if (b && b.want === true) return out({ ok: true, codes: await pcCodes(env) });
  const k = new Date(now + 9 * 3600e3), today = k.toISOString().slice(0, 10);
  if (!b || b.d !== today || !(k.getUTCDay() % 6) || hm(k) < 931) return out({ ok: false, error: "오늘 장이 끝난 뒤의 오늘 종가만 받아요" }, 400);
  const L = (Array.isArray(b.q) ? b.q : []).slice(0, 200).filter(x => Array.isArray(x) && /^[0-9A-Z]{6}$/.test(x[0]) && Number.isInteger(x[1]) && x[1] > 0 && x[1] < 1e8 && /^(09|1[0-5]):[0-5]\d$/.test(x[2]) && x[2] <= "15:30");
  if (!L.length) return out({ ok: false, error: "쓸 수 있는 값이 없어요" }, 400);
  return out({ ok: true, ...(await pcSave(env, b.d, L)) });
}
