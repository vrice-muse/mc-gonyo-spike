// Arkor spike: measure (1) WebSocket upgrade to native Worker/DO,
// (2) DO CPU limit with limits.cpu_ms=300000, (3) subrequest ceiling.
export class SpikeDO {
  constructor(state) { this.state = state; }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      server.accept();
      server.addEventListener("message", (e) => server.send(e.data));
      return new Response(null, { status: 101, webSocket: client });
    }
    if (url.pathname === "/burn") {
      const secs = Math.min(Number(url.searchParams.get("s") || 35), 320);
      const t0 = Date.now();
      let x = 0;
      while (Date.now() - t0 < secs * 1000) { for (let i = 0; i < 1e6; i++) x += Math.sqrt(i); }
      return Response.json({ burned_s: (Date.now() - t0) / 1000, x });
    }
    if (url.pathname === "/sub") {
      const n = Math.min(Number(url.searchParams.get("n") || 60), 2000);
      let ok = 0, err = null;
      for (let i = 0; i < n; i++) {
        try { const r = await fetch("https://example.com/?i=" + i); await r.text(); ok++; }
        catch (e) { err = String(e); break; }
      }
      return Response.json({ requested: n, ok, err });
    }
    return new Response("spike do ok");
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return new Response("arkor spike ok");
    const id = env.SPIKE.idFromName("main");
    return env.SPIKE.get(id).fetch(request);
  },
};
