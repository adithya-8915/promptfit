// Tiny static server for PromptFit. No dependencies, runs with Bun.
const PUBLIC_DIR = `${import.meta.dir}/public`;

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: Number(process.env.PORT) || 3000,
  async fetch(req) {
    const url = new URL(req.url);
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    if (path.includes("..")) return new Response("Bad request", { status: 400 });

    const file = Bun.file(PUBLIC_DIR + path);
    if (await file.exists()) return new Response(file);
    return new Response("Not found", { status: 404 });
  },
});

console.log(`PromptFit is running at http://${server.hostname}:${server.port}`);
