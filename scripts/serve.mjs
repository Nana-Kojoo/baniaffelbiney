/* Minimal static server for previewing public/ locally. Usage: npm run serve [-- port] */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
const PORT = Number(process.argv[2] || process.env.PORT || 8080);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2",
};

/* Apply the "/*" block of public/_headers (as Netlify would), so the CSP is exercised locally. */
function siteHeaders() {
  const f = path.join(ROOT, "_headers");
  if (!fs.existsSync(f)) return {};
  const out = {}; let inAll = false;
  for (const line of fs.readFileSync(f, "utf8").split("\n")) {
    if (!line.startsWith(" ")) { inAll = line.trim() === "/*"; continue; }
    const i = line.indexOf(":");
    if (inAll && i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  // Local preview runs over plain http, so drop the https-only directives.
  delete out["Strict-Transport-Security"];
  // Locally, the browser also reports any CSP violation to this server, which prints it.
  if (out["Content-Security-Policy"]) out["Content-Security-Policy"] = out["Content-Security-Policy"].replace(/;\s*upgrade-insecure-requests/, "") + "; report-uri /__csp-report";
  return out;
}

http.createServer((req, res) => {
  for (const [k, v] of Object.entries(siteHeaders())) if (v) res.setHeader(k, v);
  // Imitate Netlify Forms locally: accept the POST, print it, and reply 200. Nothing is delivered.
  if (req.method === "POST") {
    const chunks = []; let size = 0;
    req.on("data", (chunk) => { size += chunk.length; if (size > 10e6) req.destroy(); else chunks.push(chunk); });
    req.on("end", () => {
      const raw = Buffer.concat(chunks);
      const body = raw.toString("utf8");
      if (req.url.startsWith("/__csp-report")) {
        try {
          const r = JSON.parse(body)["csp-report"] || {};
          console.log(`[preview] CSP VIOLATION on ${r["document-uri"]}: ${r["violated-directive"]} blocked ${r["blocked-uri"] || "inline"}`);
        } catch { console.log("[preview] CSP violation report:", body); }
        res.writeHead(204).end();
        return;
      }
      console.log("\n[preview] Form submission received (not delivered when previewing locally):");
      const boundary = /multipart\/form-data;.*boundary=(?:"([^"]+)"|([^;]+))/i.exec(req.headers["content-type"] || "");
      if (boundary) {
        // Multipart (forms with a file upload): print each field, and only the name and size of files.
        for (const part of raw.toString("latin1").split("--" + (boundary[1] || boundary[2])).slice(1, -1)) {
          const [head, ...rest] = part.split("\r\n\r\n");
          const value = rest.join("\r\n\r\n").replace(/\r\n$/, "");
          const name = /name="([^"]*)"/.exec(head)?.[1];
          const filename = /filename="([^"]*)"/.exec(head)?.[1];
          if (filename !== undefined) console.log(`  ${name}: [file] ${filename || "(none)"} (${Buffer.byteLength(value, "latin1")} bytes)`);
          else if (name) console.log(`  ${name}: ${Buffer.from(value, "latin1").toString("utf8")}`);
        }
      } else {
        for (const [k, v] of new URLSearchParams(body)) console.log(`  ${k}: ${v}`);
      }
      res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end("OK");
    });
    return;
  }
  let p;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400).end(); return; }
  let file = path.join(ROOT, p);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!p.endsWith("/")) { res.writeHead(301, { Location: p + "/" }).end(); return; }
    file = path.join(file, "index.html");
  }
  if (!fs.existsSync(file)) {
    res.writeHead(404, { "Content-Type": TYPES[".html"] });
    fs.createReadStream(path.join(ROOT, "404.html")).pipe(res);
    return;
  }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Previewing public/ at http://localhost:${PORT}`));
