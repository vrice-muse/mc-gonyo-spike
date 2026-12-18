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
      const iters = Math.min(Number(url.searchParams.get("iters") || 1e8), 3e10);
      let x = 0;
      for (let i = 0; i < iters; i++) x += Math.sqrt(i);
      return Response.json({ iters, x });
    }
    if (url.pathname === "/sleep") {
      const secs = Math.min(Number(url.searchParams.get("s") || 5), 320);
      await new Promise((r) => setTimeout(r, secs * 1000));
      return Response.json({ slept_s: secs });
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
