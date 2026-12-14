// ORBITAL 서버(Worker). 지금은 상태 확인만 하고, 나머지는 앱 화면(정적 파일)으로 넘긴다.
// 이후 단계: /api/ask(바로질문), /api/sync(동기화), /api/backup(백업)
const WORKER_VERSION = "cf-1";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, worker: WORKER_VERSION, time: new Date().toISOString() });
    }
    if (url.pathname.startsWith("/api/")) {
      return Response.json({ ok: false, error: "not found" }, { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
};
