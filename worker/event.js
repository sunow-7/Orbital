// ORBITAL 행사 날짜 찾기 — 「○○중학교 졸업식」처럼 이름만 적으면 날짜를 찾아 준다. (/api/gas action: findEvent)
// - 학교 행사: 나이스 교육정보 개방포털(open.neis.go.kr) 학사일정. AI를 쓰지 않는다. 열쇠 없이 쓰면 한 번에 5줄만 오므로 며칠씩 나눠 묻는다.
// - 그 밖의 행사: 인터넷 검색 결과를 AI가 읽고 날짜를 고른다(ask = ai.js 의 askAI).
// 답: {found:true, date, end?, time?, place, src:{title,uri}, sure, schools?} · {found:false, why, schools?} · {err}
const NEIS = "https://open.neis.go.kr/hub/";
const HOME = "F10";            // 같은 이름의 학교가 여럿이면 광주를 먼저
const OFFICE = { 서울: "B10", 부산: "C10", 대구: "D10", 인천: "E10", 광주: "F10", 대전: "G10", 울산: "H10", 세종: "I10", 경기: "J10", 강원: "K10", 충북: "M10", 충남: "N10", 전북: "P10", 전남: "Q10", 경북: "R10", 경남: "S10", 제주: "T10" };
const MAX_CALLS = 40;          // 한 번 요청에 밖으로 나갈 수 있는 수(무료 50) 안에서

const KINDS = [
  { re: /졸업/, hit: n => /졸업/.test(n) && !/사정|예행|연습|앨범|사진/.test(n), win: "end" },
  { re: /종업/, hit: n => /종업/.test(n), win: "end" },
  { re: /입학/, hit: n => /입학/.test(n) && !/전형|원서|설명|배정/.test(n), win: "start" },
  { re: /개학|시업/, hit: n => /개학|시업/.test(n) },
  { re: /방학/, hit: n => /방학/.test(n) },
  { re: /중간고사/, hit: n => /중간|1차|1회/.test(n) && /고사|평가|시험/.test(n) },
  { re: /기말고사/, hit: n => /기말|2차|2회/.test(n) && /고사|평가|시험/.test(n) },
  { re: /체육대회|운동회/, hit: n => /체육|운동회|한마당/.test(n) },
  { re: /축제|학예회/, hit: n => /축제|학예|예술제|발표회/.test(n) },
];

const p2 = n => String(n).padStart(2, "0");
const iso = d => d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate());
const day = s => new Date(s + "T00:00:00Z");
const plus = (s, n) => iso(new Date(day(s).getTime() + n * 86400000));
const ymd = s => s.replace(/-/g, "");
const seoulToday = () => iso(new Date(Date.now() + 9 * 3600000));

/* 「동명중」 → 「동명중학교」 */
export function schoolOf(q) {
  const m = String(q).match(/(?:^|\s)([가-힣A-Za-z0-9]+?)(초등학교|여자중학교|여자고등학교|중학교|고등학교|여중|여고|초|중|고)(?=\s|$)/);
  if (!m || m[1].length < 2) return "";
  return m[1] + ({ 초: "초등학교", 중: "중학교", 고: "고등학교", 여중: "여자중학교", 여고: "여자고등학교" }[m[2]] || m[2]);
}

/* Accept 를 application/json 으로 보내면 나이스가 500을 준다 */
async function neis(ctx, ep, params) {
  if (ctx.n >= MAX_CALLS) return { rows: [], total: 0 };
  ctx.n++;
  const res = await fetch(NEIS + ep + "?" + new URLSearchParams({ Type: "json", pIndex: "1", pSize: "100", ...params }), { headers: { Accept: "*/*" }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error("나이스 응답 " + res.status);
  const o = JSON.parse(await res.text());
  if (o.RESULT) { if (o.RESULT.CODE === "INFO-200") return { rows: [], total: 0 }; throw new Error("나이스: " + String(o.RESULT.MESSAGE || o.RESULT.CODE).slice(0, 80)); }
  const b = o[ep] || [];
  return { rows: (b[1] && b[1].row) || [], total: ((b[0] && b[0].head && b[0].head[0]) || {}).list_total_count || 0 };
}

const schoolRow = r => ({ office: r.ATPT_OFCDC_SC_CODE, code: r.SD_SCHUL_CODE, name: r.SCHUL_NM, addr: String(r.ORG_RDNMA || r.LCTN_SC_NM || "").trim() });

async function findSchools(ctx, name, region) {
  const asks = region ? [{ ATPT_OFCDC_SC_CODE: OFFICE[region] }] : [{ ATPT_OFCDC_SC_CODE: HOME }, {}];
  const rs = await Promise.all(asks.map(a => neis(ctx, "schoolInfo", { SCHUL_NM: name, ...a })));
  const seen = new Set(), out = [];
  rs.flatMap(r => r.rows).map(schoolRow).forEach(s => { if (!seen.has(s.code) && s.name.endsWith(name)) { seen.add(s.code); out.push(s); } });
  return out;
}

/* 찾을 기간: 졸업·종업은 12월 중순~2월, 입학은 3월 초, 나머지는 오늘부터 약 100일 */
export function windowOf(kind, today) {
  const y = +today.slice(0, 4), m = +today.slice(5, 7);
  if (kind.win === "end") { const y0 = m <= 2 ? y - 1 : y, a = y0 + "-12-15", b = plus((y0 + 1) + "-03-01", -1); return [a > today ? a : today, b]; }
  if (kind.win === "start") { const y0 = today > y + "-03-10" ? y + 1 : y, a = y0 + "-03-01"; return [a > today ? a : today, y0 + "-03-10"]; }
  return [today, plus(today, 100)];
}

async function findInSchool(ctx, s, kind, today) {
  const [from, to] = windowOf(kind, today), wins = [];
  for (let a = from; a <= to; a = plus(a, 3)) wins.push([a, plus(a, 2) < to ? plus(a, 2) : to]);
  const base = { ATPT_OFCDC_SC_CODE: s.office, SD_SCHUL_CODE: s.code };
  const get = async ([a, b]) => {
    const r = await neis(ctx, "SchoolSchedule", { ...base, AA_FROM_YMD: ymd(a), AA_TO_YMD: ymd(b) });
    let rows = r.rows;
    if (r.total > rows.length && a < b && !rows.some(x => kind.hit(String(x.EVENT_NM || "")))) {
      const ds = []; for (let d = a; d <= b; d = plus(d, 1)) ds.push(d);
      rows = (await Promise.all(ds.map(d => neis(ctx, "SchoolSchedule", { ...base, AA_YMD: ymd(d) })))).flatMap(x => x.rows);
    }
    return rows.filter(x => kind.hit(String(x.EVENT_NM || "")));
  };
  for (let i = 0; i < wins.length; i += 5) {
    const hits = (await Promise.all(wins.slice(i, i + 5).map(get))).flat().sort((a, b) => String(a.AA_YMD).localeCompare(String(b.AA_YMD)));
    if (hits.length) return { date: hits[0].AA_YMD.replace(/(\d{4})(\d\d)(\d\d)/, "$1-$2-$3"), event: hits[0].EVENT_NM };
  }
  return null;
}

const okDate = s => /^\d{4}-\d\d-\d\d$/.test(s || "") && !isNaN(day(s)) && iso(day(s)) === s;

async function webEvent(q, today, ask) {
  const r = await ask({
    search: true, fast: true, sq: q + " " + today.slice(0, 4) + " 날짜 일정",
    question: "[질문]\n「" + q + "」이(가) 열리는 날짜를 찾으세요. 오늘(" + today + ") 이후 가장 가까운 것이어야 해요.\n\n" +
      "[규칙] 검색 결과에 날짜가 적혀 있을 때만 found를 true로. 짐작하거나 지난해 날짜로 미루어 정하지 마세요. 같은 이름의 다른 행사이거나 확정 전이면 sure를 false로. " +
      "다른 말 없이 JSON 하나만 출력: " + '{"found":true|false,"sure":true|false,"date":"YYYY-MM-DD","end":"YYYY-MM-DD 또는 빈칸","time":"HH:MM 또는 빈칸","place":"장소 또는 빈칸","src":"날짜가 적힌 검색 결과 번호(숫자)"}',
  });
  if (r.err) return { err: r.err };
  if (!r.searched) return { err: "인터넷 검색이 안 됐어요" };
  let o = null; try { o = JSON.parse((String(r.answer).match(/\{[\s\S]*\}/) || [""])[0]); } catch {}
  if (!o) return { err: "AI 답을 읽지 못했어요" };
  if (!o.found || !okDate(o.date) || o.date < today) return { found: false, why: "검색해도 앞으로의 날짜가 나오지 않았어요" };
  const ss = r.sources || [], src = ss[(parseInt(String(o.src).replace(/\D/g, ""), 10) || 1) - 1] || ss[0] || null;
  return { found: true, sure: o.sure === true && !!src, date: o.date, end: okDate(o.end) && o.end > o.date ? o.end : "", time: /^([01]\d|2[0-3]):[0-5]\d$/.test(o.time || "") ? o.time : "", place: String(o.place || "").slice(0, 80), src };
}

export async function findEvent(obj, ask) {
  const q = String(obj.q || "").trim().slice(0, 120), today = seoulToday();
  if (!q) return { err: "찾을 행사가 비어 있어요" };
  const name = schoolOf(q), kind = KINDS.find(k => k.re.test(q));
  if (!name || !kind) return await webEvent(q, today, ask);
  const ctx = { n: 0 };
  const region = Object.keys(OFFICE).find(r => q.split(/\s+/).includes(r)) || "";
  let list = await findSchools(ctx, name, region);
  const pick = obj.school && /^\d{5,10}$/.test(String(obj.school.code)) && /^[A-Z]\d\d$/.test(String(obj.school.office)) ? { office: obj.school.office, code: String(obj.school.code), name: String(obj.school.name || name).slice(0, 60), addr: String(obj.school.addr || "").slice(0, 100) } : null;
  if (!list.length && !pick) return { found: false, why: "「" + name + "」을(를) 나이스에서 찾지 못했어요" };
  const local = list.filter(s => s.office === HOME);
  const s = pick || (list.length === 1 ? list[0] : local.length === 1 ? local[0] : null);
  if (!s) return { found: false, choose: true, why: "같은 이름의 학교가 여러 곳이에요. 골라 주세요", schools: list };
  const hit = await findInSchool(ctx, s, kind, today), schools = list.filter(x => x.code !== s.code);
  if (!hit) return { found: false, why: s.name + " 학사일정에 아직 올라오지 않았어요", school: s, schools };
  return { found: true, sure: true, date: hit.date, end: "", time: "", place: s.name + (s.addr ? " · " + s.addr : ""), school: s, schools, src: { title: "나이스 학사일정 「" + hit.event + "」", uri: "" } };
}
