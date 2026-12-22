# 조건식 백테스트 (12/22)

worker/stock.js 의 SEED(영웅문 조건식)와 같은 계산(test, fixSet, ruleOf)을 과거 약 4년 일봉에 돌린다. Worker가 아니라 따로 돌리는 도구.

1. `NODE_USE_ENV_PROXY=1 node fetch.mjs` — 종목 목록(stk:snap 복사본 /tmp/stk/kv.json)으로 야후 일봉을 /tmp/bt/data 에 받음
2. `node bt.mjs` — /tmp/bt/result.json (조건식별 기간 끝까지 / 손절·익절 규칙대로, 앞 기간 vs 최근 1년, 수익 곡선)
3. `node base.mjs` — 기준선(거래대금 100억 넘는 아무 종목) 평균

주의: 지금 상장 종목만(상장폐지 빠짐), 바닥권안정주(과거 PBR·유보율 없음)는 제외.
4. `fetchm.mjs` + `mom.mjs` — 월봉 10년으로 분기마다 갈아타기(모멘텀) 시험
5. `ai/` — AI 예측 시험 (prep.py → wf.py 달마다 재학습 → eval.py). 통과 기준은 ai/criteria.md (결과 보기 전 작성). pip: scikit-learn pandas pyarrow
6. `naver/` — 네이버 시세로 다시 검증 (why.mjs: 야후 종가 = 동시호가 전 가격 확인 · fetch*.mjs 받기 · prep/wf 머신러닝 재검증 · sim.mjs 1억 계좌로 파는 방식 5가지 비교)
7. `filter/` — 조건식 신호 거르기 비교 (변동성 상위 30% 빼기 / AI 점수 하위 50% 빼기). 기준은 filter/criteria.md
8. `chart/` — 차트 그림 시험 (gen.py 200장, pred.txt = Claude 답, key.json = 정답). 95/200 탈락
9. `entropy/` — 순열 엔트로피 3등분별 AI 순위 상관. 낮을수록 덜 맞음 → 탈락
10. `bubble/` — 거품 B = ln(주가 변화) − ln(이익 변화), 상위 20% 다음 1년 −15.6%p (3기간, 기준 통과)
11. `noise/` — 선별 5종목 노이즈 재현 + 숨긴 2차계 감정(40일, ζ 0.2) → 칼만이 사분면을 되찾는 비율
12. `greedfear/` — z = 이격 + i·속도, r 상위에서 2사분면 − 4사분면 +0.20%p, 아는 효과 빼면 −0.02 → 탈락
13. `luxmarchesi/` — 탐욕·공포 행위자 모형, 기본 값 그대로: 변동성 뭉침만 재현, 꼬리 얇고 수익이 추세로 이어짐(ac1 0.5) → 부분 재현
14. `surge/` — 거래대금 급증이 다음 20일 흔들림을 더 맞히나: 계수가 마이너스(−0.04), 거르기도 B보다 못함 → 탈락
15. `factor/` — 팩터 빼고 α: AI 예측 남음(t 4.9, 혼자일 때의 절반), 거품 B는 2026(8달)에서 사라짐
16. `map3d/` — 시장 몫 뺀 상관으로 군 나누기(평균 연결) + t-SNE 3D 지도, 종목별 1·2·3차 가격 연관
17. `swell/` — 아직 산이 아닌 군 중 막 부푸는 군의 다음 20일: 해 A −0.33, 해 B +0.63%p → 탈락
