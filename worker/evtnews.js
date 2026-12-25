// ORBITAL 이벤트별주가 — 뉴스 받기와 추리기 재료 (worker/evt.js 가 부름)
// - 원문이 나오는 곳(공시, 미국 정부)은 5분마다 제목만 받는다. 언론 기사는 추릴 때만 Tavily 뉴스 검색으로 찾는다
// - 약관이 자동 수집이나 AI 활용을 막는 언론사(연합뉴스·한국경제·매일경제 등)는 받지 않고 검색에서도 뺀다
// - 화면에는 제목과 링크만. 본문은 저장하지 않는다. KV evt:n 하나만 씀
export const NK = "evt:n";
const KEEP = 7 * 864e5, MAX = 160;
const DART = /공급계약|신규\s*시설\s*투자|자기주식\s*(취득|소각)|주식\s*소각|특허권|타법인\s*주식|영업\s*(양수|양도)|합병|기술\s*이전|투자판단|품목허가|임상/, DART_NO = /해지|철회|자회사의 주요경영사항.*배당/;
const WH_NO = /message on|proclamation on .*(day|week|month)|nominations? sent|birthday|christmas|holiday|first lady|flag/i;
const FR = "https://www.federalregister.gov/api/v1/documents.json?per_page=10&order=newest&fields[]=title&fields[]=html_url&fields[]=publication_date&conditions[agencies][]=industry-and-security-bureau";
// c: 나라, g: 도는 차례 (0은 5분마다, 나머지는 돌아가며 하나씩)
const SRC = [
  { s: "공시", c: "한국", g: 0, u: "https://dart.fss.or.kr/api/todayRSS.xml", ok: t => DART.test(t) && !DART_NO.test(t) },
  { s: "백악관", c: "미국", g: 1, u: "https://www.whitehouse.gov/presidential-actions/feed/", ok: t => !WH_NO.test(t) },
  { s: "미국 연준", c: "미국", g: 2, u: "https://www.federalreserve.gov/feeds/press_all.xml" },
  { s: "미국 무역대표부", c: "미국", g: 3, u: "https://ustr.gov/rss.xml" },
  { s: "미국 상무부 수출통제", c: "미국", g: 4, u: FR, json: 1 },
];
const BAN = ["yna.co.kr", "yonhapnews.co.kr", "hankyung.com", "mk.co.kr", "naver.com", "news.google.com", "nate.com", "prnewswire.com"];
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const plain = s => String(s || "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))).replace(/&(\w+);/g, (m, k) => ENT[k] ?? m).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
const time = s => { const t = Date.parse(s); return isFinite(t) ? t : 0; };
const web = u => /^https?:\/\/[^\s"'<>]+$/.test(u);
// 긴 본문은 훑지 않고 <item> 앞머리의 제목·링크·시각만 뽑는다
export function rss(x) {
  const out = []; let i = 0;
  while (out.length < 40 && (i = x.indexOf("<item", i)) >= 0) { const e = x.indexOf("</item>", i), b = x.slice(i, e < 0 ? undefined : e); i = e < 0 ? x.length : e;
    const f = k => { const a = b.indexOf("<" + k + ">"); if (a < 0) return ""; const z = b.indexOf("</" + k + ">", a); return z < 0 ? "" : plain(b.slice(a + k.length + 2, z)); };
    out.push({ t: f("title"), u: f("link"), p: time(f("pubDate") || f("dc:date")) }); }
  return out;
}
const get = async (u, o) => { const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (compatible; rss-reader/1.0)" }, signal: AbortSignal.timeout(12000), ...o }); if (!r.ok) throw new Error("응답 " + r.status); return r; };
export async function feed(env) { try { return JSON.parse(await env.BACKUP.get(NK) || "null") || { it: [], er: {} }; } catch { return { it: [], er: {} }; } }
// 5분마다: 공시 + 미국 한 곳. 새 제목이 있거나 받기가 되고 안 되고가 바뀐 때만 저장
export async function collect(env, now, every) {
  const turn = Math.floor(now / 3e5) % (SRC.length - 1) + 1, F = await feed(env), had = new Set(F.it.map(x => x.u)); let ch = false;
  await Promise.all(SRC.filter(z => every || z.g === 0 || z.g === turn).map(async z => {
    let er = "";
    try {
      const r = await get(z.u), L = z.json ? ((await r.json()).results || []).map(x => ({ t: plain(x.title), u: String(x.html_url), p: time(x.publication_date + "T00:00:00Z"), dd: 1 })) : rss(await r.text());
      for (const x of L) if (x.t && web(x.u) && !had.has(x.u) && now - (x.p || now) < KEEP && (!z.ok || z.ok(x.t))) { had.add(x.u); F.it.push({ t: x.t.slice(0, 160), u: x.u, s: z.s, c: z.c, p: x.p || now, ...(x.p ? {} : { sn: 1 }), ...(x.dd ? { dd: 1 } : {}) }); ch = true; }
    } catch (e) { er = String(e.message).slice(0, 60); }
    if ((F.er[z.s] || "") !== er) { if (er) F.er[z.s] = er; else delete F.er[z.s]; ch = true; }
  }));
  if (ch) { F.it = F.it.filter(x => now - x.p < KEEP).sort((a, b) => b.p - a.p).slice(0, MAX); F.at = now; await env.BACKUP.put(NK, JSON.stringify(F)); }
  return F;
}
// 언론 기사: 한국 둘, 미국 둘을 최근 닷새에서 찾는다 (검색 4번)
const ASK = ["특징주 수주 공급계약 신기술 상용화", "산업 정책 발표 규제 공급 부족 수출 통제", "breaking technology semiconductor energy deal breakthrough announcement", "tariff export controls shortage ceasefire policy announcement markets"];
export async function press(env, now) {
  if (!env.TAVILY_API_KEY) return { it: [], err: "뉴스 검색 열쇠(TAVILY_API_KEY)가 없어요" };
  let err = ""; const day = new Date(now - 5 * 864e5).toISOString().slice(0, 10), seen = new Set();
  const R = await Promise.all(ASK.map(async query => { try {
    const r = await get("https://api.tavily.com/search", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + env.TAVILY_API_KEY }, body: JSON.stringify({ query, topic: "news", search_depth: "basic", max_results: 10, start_date: day, exclude_domains: BAN }) });
    return ((await r.json()).results || []).map(x => ({ t: plain(x.title).slice(0, 160), u: String(x.url || ""), s: String(x.url || "").replace(/^https?:\/\/(www\.)?/, "").split("/")[0], c: /[가-힣]/.test(x.title) ? "한국" : "해외", p: time(x.published_date), x: plain(x.content).slice(0, 220) }));
  } catch (e) { err = "뉴스 검색: " + String(e.message).slice(0, 60); return []; } }));
  return { it: R.flat().filter(x => x.t && web(x.u) && !BAN.some(b => x.s === b || x.s.endsWith("." + b)) && (!x.p || now - x.p < KEEP) && !seen.has(x.u) && seen.add(x.u)), err };
}
