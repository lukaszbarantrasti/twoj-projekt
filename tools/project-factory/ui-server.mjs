#!/usr/bin/env node
import http from "node:http";
import { fileURLToPath } from "node:url";
import { parseIdeas, rankIdeas, renderIdeaSelection } from "./idea-selector.mjs";

export function createUiServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");

    if (req.method === "GET" && url.pathname === "/health") {
      return sendJson(res, 200, { status: "ok" });
    }

    if (req.method === "GET" && url.pathname === "/") {
      return sendHtml(res, renderHomePage());
    }

    if (req.method === "POST" && url.pathname === "/api/rank") {
      try {
        const body = await readJson(req);
        const rankedIdeas = rankIdeas(parseIdeas(body.ideasText));
        return sendJson(res, 200, {
          status: "PASS",
          selected: rankedIdeas[0],
          ranking: rankedIdeas,
          markdown: renderIdeaSelection(rankedIdeas)
        });
      } catch (error) {
        return sendJson(res, 400, {
          status: "FAIL",
          error: error.message
        });
      }
    }

    return sendJson(res, 404, { error: "not_found" });
  });
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 3020);
  const server = createUiServer();
  server.listen(port, () => {
    console.log(`Project Factory UI: http://localhost:${port}`);
  });
}

function renderHomePage() {
  return `<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Project Factory</title>
  <style>
    :root {
      --ink: #03173B;
      --red: #F20316;
      --line: #E3E7EE;
      --surface: #F7F8FB;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, system-ui, sans-serif;
      color: var(--ink);
      background: white;
    }
    main {
      max-width: 1120px;
      margin: 0 auto;
      padding: 32px 20px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(320px, 420px);
      gap: 24px;
    }
    h1 { margin: 0 0 8px; font-size: 30px; line-height: 1.15; }
    p { line-height: 1.55; }
    textarea {
      width: 100%;
      min-height: 520px;
      padding: 14px;
      border: 1px solid var(--line);
      border-radius: 8px;
      font: 14px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace;
    }
    button {
      height: 42px;
      padding: 0 16px;
      border: 0;
      border-radius: 8px;
      background: var(--red);
      color: white;
      font-weight: 700;
      cursor: pointer;
    }
    .panel {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 16px;
      background: var(--surface);
    }
    .rank {
      display: grid;
      grid-template-columns: 36px 1fr auto;
      gap: 10px;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid var(--line);
    }
    .rank:last-child { border-bottom: 0; }
    .badge {
      display: inline-flex;
      padding: 2px 8px;
      border-radius: 999px;
      background: white;
      border: 1px solid var(--line);
      font-size: 12px;
      font-weight: 700;
    }
    .error { color: var(--red); font-weight: 700; }
    @media (max-width: 860px) {
      main { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <main>
    <section>
      <h1>Project Factory</h1>
      <p>Wklej 2-6 pomysłów jako nagłówki <code>## Nazwa pomysłu</code>. System zrobi ranking i wskaże kandydat do pakietu projektu.</p>
      <textarea id="ideas"># Monday Ideas

## Damage Photo Intake
Problem: Claims teams receive vehicle damage photos without a consistent project brief, requirements, risks, or verification plan.
Cel: Create a small internal tool that turns a damage-reporting idea into an approved project package before implementation.
Uzytkownicy: Product owner, claims operations lead, engineering lead, security reviewer.
Zakres MVP: Intake form, generated requirements, PRD skeleton, backlog skeleton, risk triage, release-readiness checklist, and starter scaffold.
Ograniczenia: No production customer data in the Monday smoke test. No autonomous legal or privacy approval.

### Wymagania
- Import a short project brief from a Markdown file.
- Generate stable requirement IDs for the new project.
- Generate PRD, backlog, risks, and verification artifacts.
- Generate a minimal Node.js scaffold with a smoke test.

## Autonomous Claims Decision
Problem: Claim decisions take time and require many manual checks.
Cel: Automate claim approval decisions.
Uzytkownicy: Claims operations, legal reviewer, customers.
Zakres MVP: AI recommends whether a claim should be accepted or rejected.
Ograniczenia: Uses personal data and may affect customer outcomes.</textarea>
      <p><button id="rank">Wybierz pomysł</button></p>
    </section>
    <aside class="panel">
      <h2>Wynik</h2>
      <div id="result">Jeszcze nic nie oceniono.</div>
    </aside>
  </main>
  <script>
    const button = document.getElementById("rank");
    const ideas = document.getElementById("ideas");
    const result = document.getElementById("result");

    button.addEventListener("click", async () => {
      result.textContent = "Oceniam...";
      const response = await fetch("/api/rank", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ideasText: ideas.value })
      });
      const payload = await response.json();

      if (!response.ok) {
        result.innerHTML = '<p class="error">' + escapeHtml(payload.error) + '</p>';
        return;
      }

      result.innerHTML = [
        '<p>Wybrano: <strong>' + escapeHtml(payload.selected.title) + '</strong></p>',
        ...payload.ranking.map((idea, index) => (
          '<div class="rank"><strong>' + (index + 1) + '</strong><span>' +
          escapeHtml(idea.title) + '<br><small>' + escapeHtml(idea.recommendation) +
          '</small></span><span class="badge">' + idea.score + '</span></div>'
        ))
      ].join("");
    });

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[char]);
    }
  </script>
</body>
</html>`;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error("Request body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload, null, 2));
}

function sendHtml(res, html) {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
}
