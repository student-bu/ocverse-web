import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { isIP } from "node:net";
import { get as httpGet } from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ipaddr from "ipaddr.js";
import { convert } from "html-to-text";
const run = promisify(execFile);
const fileMax = 25 * 1024 * 1024;
const swift = fileURLToPath(new URL("./Recognize.swift", import.meta.url));
const extList = [
  "doc",
  "docx",
  "rtf",
  "pdf",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "heic",
  "tiff",
];
async function read(stream, max) {
  const buffers = [];
  let total = 0;
  for await (const chunk of stream) {
    total += chunk.length;
    if (total > max) throw Error("内容过大，请分批导入");
    buffers.push(chunk);
  }
  return Buffer.concat(buffers);
}
export function publicAddress(ip) {
  const a = ipaddr.process(ip);
  return (
    a.range() === "unicast" &&
    (a.kind() === "ipv4" || a.match(ipaddr.parse("2000::"), 3))
  );
}
async function webpage(raw, signal, depth = 0) {
  const url = new URL(raw);
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.port ||
    url.username ||
    url.password ||
    depth > 3
  )
    throw Error("只支持标准端口的公开网页");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(host, { all: true });
  // macOS tunnel DNS may map a public HTTPS hostname to a synthetic endpoint.
  // Never allow numeric, local, custom port or plain HTTP access to that subnet.
  const tunnel =
    url.protocol === "https:" &&
    !isIP(host) &&
    /\.[a-z]{2,}$/.test(host) &&
    !/\.(?:local|localhost|internal|arpa|lan|home|test|invalid)$/.test(host) &&
    addresses.length === 1 &&
    /^198\.1[89]\./.test(addresses[0].address);
  if (
    !addresses.length ||
    (!tunnel && addresses.some((a) => !publicAddress(a.address)))
  )
    throw Error("仅可读取公开网页，请使用 HTTPS");
  const chosen = addresses.find((a) => a.family === 4) || addresses[0];
  // Pin the validated address and recheck every redirect. Never forward browser credentials.
  const response = await new Promise((resolve, reject) => {
    const req = (url.protocol === "https:" ? get : httpGet)(
      url,
      {
        family: chosen.family,
        autoSelectFamily: false,
        lookup: (_h, _o, cb) => cb(null, chosen.address, chosen.family),
        signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
        headers: {
          Accept: "text/html,text/plain,application/pdf",
          "Accept-Encoding": "identity",
        },
      },
      resolve,
    );
    req.on("error", reject);
  });
  if (
    [301, 302, 303, 307, 308].includes(response.statusCode) &&
    response.headers.location
  ) {
    response.destroy();
    return webpage(
      new URL(response.headers.location, url).href,
      signal,
      depth + 1,
    );
  }
  if (response.statusCode !== 200) {
    response.destroy();
    throw Error("网页无法访问，请复制正文");
  }
  const mime = response.headers["content-type"] || "";
  if (mime.includes("application/pdf"))
    return extract(await read(response, fileMax), "pdf", signal);
  if (!/^(text\/(html|plain|markdown)|application\/xhtml)/i.test(mime)) {
    response.destroy();
    throw Error("请下载文档后导入");
  }
  const data = await read(response, 4 * 1024 * 1024);
  const html = new TextDecoder(
    mime.match(/charset=["']?([\w-]+)/i)?.[1] || "utf-8",
  ).decode(data);
  return /html/i.test(mime)
    ? convert(html, {
        wordwrap: false,
        selectors: [
          "nav",
          "footer",
          "script",
          "style",
          "img",
          "noscript",
          "header",
          "form",
        ]
          .map((selector) => ({ selector, format: "skip" }))
          .concat([{ selector: "a", format: "inline" }]),
      })
    : html;
}
async function extract(data, ext, signal, page = 0) {
  if (!extList.includes(ext) || process.platform !== "darwin")
    throw Error("请在 macOS 本机导入文档或粘贴文本");
  const tmp = await mkdtemp(join(tmpdir(), "ocverse-"));
  try {
    const file = join(tmp, "input." + ext);
    await writeFile(file, data, { mode: 0o600 });
    const word = ["doc", "docx", "rtf"].includes(ext);
    const { stdout } = await run(
      word ? "/usr/bin/textutil" : "/usr/bin/swift",
      word
        ? ["-convert", "txt", "-format", ext, "-stdout", "-noload", file]
        : [swift, file, String(page)],
      { signal, timeout: 150000, maxBuffer: 5 * 1024 * 1024 },
    );
    return word ? stdout : JSON.parse(stdout);
  } catch {
    throw Error(
      "无法提取。请检查文档格式、密码或 PDF 页数（最多 150 页），扫描件可拆分重试",
    );
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}
export function localImports(server) {
  server.middlewares.use("/__oc/read", async (req, res) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    const host = req.headers.host;
    if (
      req.method !== "POST" ||
      !/^127\.0\.0\.1:\d+$/.test(host) ||
      req.headers.origin !== "http://" + host ||
      req.headers["x-oc-import"] !== "manual"
    ) {
      res.statusCode = 403;
      res.end("{}");
      return;
    }
    try {
      const ext = req.headers["x-oc-type"];
      const data = await read(req, ext === "url" ? 8192 : fileMax);
      const page = Number(req.headers["x-oc-page"] || 0);
      if (!Number.isInteger(page) || page < 0 || page > 150)
        throw Error("页码无效");
      const controller = new AbortController();
      res.on("close", () => controller.abort());
      const raw =
        ext === "url"
          ? await webpage(data.toString(), controller.signal)
          : await extract(data, ext, controller.signal, page);
      const pages = Array.isArray(raw)
        ? raw
        : raw.split("\f").map((text) => ({
            text: text.trim(),
            kind: text.trim() ? "text" : "failed",
          }));
      const text = pages.map((p) => p.text).join("\f");
      if (text.length > 500000) throw Error("超过 50 万字，请拆分后导入");
      res.end(JSON.stringify({ text, pages }));
    } catch (e) {
      res.statusCode = 422;
      res.end(
        JSON.stringify({
          error: /[\u4e00-\u9fa5]/.test(e.message)
            ? e.message
            : "未能读取，请检查链接或粘贴原文",
        }),
      );
    }
  });
}
