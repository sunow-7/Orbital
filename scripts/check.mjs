// 빠른 점검: 배포 전에 Cloudflare가 자동 실행. 실패하면 배포가 멈춘다.
import { readFileSync, existsSync } from "node:fs";
const root = new URL("../", import.meta.url);
const read = f => readFileSync(new URL(f, root), "utf8");
const errors = [];

const html = read("index.html");
const ver = html.match(/>v(\d+\.\d+)<\/small>/)?.[1];
if (!ver) errors.push("index.html: 버전 표기(vX.Y)를 찾지 못함");

// index.html 이 부르는 파일이 있고, 버전 꼬리표(?v=)가 화면 버전과 같은지
const refs = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css))\?v=([\d.]+)"/g)];
if (!refs.length) errors.push("index.html: style.css / data.js / app.js 연결이 없음");
for (const [, file, v] of refs) {
  if (!existsSync(new URL(file, root))) errors.push(`${file}: 파일 없음`);
  if (v !== ver) errors.push(`${file}?v=${v}: 화면 버전 v${ver}과 다름 (옛 파일이 캐시될 수 있음)`);
}

// 스크립트 문법
for (const f of ["data.js", "study.js", "lec.js", "atom.js", "rel.js", "fut.js", "pf.js", "evt.js", "app.js"]) {
  try { new Function(read(f)); } catch (e) { errors.push(`${f} 문법 오류: ${e.message}`); }
}
for (const [i, m] of [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].entries()) {
  try { new Function(m[1]); } catch (e) { errors.push(`index.html 스크립트 ${i + 1} 문법 오류: ${e.message}`); }
}

// 공개 저장소에 API 키가 들어가지 않았는지
const KEY = /AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}|sk-or-[0-9A-Za-z-]{20,}|sk-ant-[0-9A-Za-z_-]{20,}/;
for (const f of ["index.html", "style.css", "data.js", "app.js", "evt.js", "fut.js", "worker/index.js", "worker/oauth.js", "worker/evt.js", "pf.js", "worker/evtfut.js", "worker/evtpf.js", "rel.js", "worker/evtrel.js", "worker/evtval.js", "worker/evtword.js", "worker/evtnews.js", "worker/evtmodel.js", "worker/stock.js", "worker/stockpub.js", "worker/pc.js"]) {
  if (existsSync(new URL(f, root)) && KEY.test(read(f))) errors.push(`${f}: API 키로 보이는 문자열이 있음 (공개 저장소!)`);
}

if (errors.length) { console.error("✖ 빠른 점검 실패\n- " + errors.join("\n- ")); process.exit(1); }
console.log(`✔ 빠른 점검 통과: v${ver}, 연결 파일 ${refs.length}개 (${refs.map(r => r[1]).join(", ")})`);
