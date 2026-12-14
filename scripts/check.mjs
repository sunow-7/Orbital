// 빠른 점검: 배포 전에 Cloudflare가 자동 실행. 실패하면 배포가 멈춘다.
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const errors = [];
const ver = html.match(/>v(\d+\.\d+)<\/small>/);
if (!ver) errors.push("버전 표기(vX.Y)를 찾지 못함");
const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
if (!blocks.length) errors.push("앱 스크립트 블록이 없음");
blocks.forEach((code, i) => { try { new Function(code); } catch (e) { errors.push(`스크립트 ${i + 1} 문법 오류: ${e.message}`); } });
if (/AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}|sk-or-[0-9A-Za-z-]{20,}/.test(html)) errors.push("API 키로 보이는 문자열이 index.html에 있음 (공개 저장소!)");
if (errors.length) { console.error("✖ 빠른 점검 실패\n- " + errors.join("\n- ")); process.exit(1); }
console.log(`✔ 빠른 점검 통과: v${ver[1]}, 스크립트 ${blocks.length}개`);
