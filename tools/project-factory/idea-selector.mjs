import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const FIELD_ALIASES = {
  problem: ["Problem"],
  users: ["Users", "Uzytkownicy", "Użytkownicy"],
  goal: ["Goal", "Cel"],
  mvp: ["MVP", "Zakres MVP"],
  constraints: ["Constraints", "Ograniczenia"]
};

export async function selectProjectIdea({ ideasPath, outDir }) {
  if (!ideasPath) {
    throw new Error("Missing required option: ideasPath");
  }
  if (!outDir) {
    throw new Error("Missing required option: outDir");
  }

  const text = await readFile(ideasPath, "utf8");
  const ideas = parseIdeas(text);
  if (ideas.length < 2) {
    throw new Error("Provide at least 2 ideas to rank");
  }
  if (ideas.length > 6) {
    throw new Error("Provide at most 6 ideas for a focused demo selection");
  }

  const rankedIdeas = rankIdeas(ideas);
  const selected = rankedIdeas[0];
  const outputDir = path.resolve(outDir);

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "idea-selection.md"), renderIdeaSelection(rankedIdeas), "utf8");
  await writeFile(path.join(outputDir, "idea-selection.json"), JSON.stringify({
    schema_version: "0.1.0",
    selected: selectedToJson(selected),
    ranking: rankedIdeas.map(selectedToJson)
  }, null, 2) + "\n", "utf8");
  await writeFile(path.join(outputDir, "selected-brief.md"), renderSelectedBrief(selected), "utf8");

  return {
    selected,
    ranking: rankedIdeas,
    files: [
      path.join(outputDir, "idea-selection.md"),
      path.join(outputDir, "idea-selection.json"),
      path.join(outputDir, "selected-brief.md")
    ]
  };
}

export function parseIdeas(text) {
  const normalized = String(text ?? "").replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    throw new Error("Ideas file is empty");
  }

  const blocks = [];
  const headingPattern = /^##\s+(.+)$/gm;
  const matches = [...normalized.matchAll(headingPattern)];

  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    const next = matches[index + 1];
    blocks.push({
      title: match[1].trim(),
      body: normalized.slice(match.index + match[0].length, next?.index ?? normalized.length).trim()
    });
  }

  if (blocks.length === 0) {
    throw new Error("Ideas file must contain ideas as level-2 headings, e.g. ## Idea name");
  }

  return blocks.map((block, index) => ({
    id: `IDEA-${String(index + 1).padStart(3, "0")}`,
    title: block.title,
    problem: getAnyField(block.body, FIELD_ALIASES.problem),
    users: getAnyField(block.body, FIELD_ALIASES.users),
    goal: getAnyField(block.body, FIELD_ALIASES.goal),
    mvp: getAnyField(block.body, FIELD_ALIASES.mvp),
    constraints: getAnyField(block.body, FIELD_ALIASES.constraints),
    requirements: extractListAfterHeading(block.body, "Wymagania").concat(extractListAfterHeading(block.body, "Requirements")),
    raw: block.body
  }));
}

export function rankIdeas(ideas) {
  return ideas
    .map((idea) => {
      const score = scoreIdea(idea);
      return {
        ...idea,
        score: score.total,
        scoreBreakdown: score.breakdown,
        recommendation: score.recommendation
      };
    })
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      return left.title.localeCompare(right.title);
    });
}

export function scoreIdea(idea) {
  const text = [
    idea.title,
    idea.problem,
    idea.users,
    idea.goal,
    idea.mvp,
    idea.constraints,
    idea.requirements.join(" ")
  ].join(" ").toLowerCase();

  const breakdown = {
    completeness: countPresent([idea.problem, idea.users, idea.goal, idea.mvp]) * 5,
    requirements: Math.min(idea.requirements.length, 4) * 3,
    demoFit: keywordScore(text, ["brief", "project", "pakiet", "scaffold", "requirements", "prd", "backlog", "verification"], 2, 16),
    feasibility: feasibilityScore(text),
    risk: riskScore(text)
  };

  const total = Object.values(breakdown).reduce((sum, value) => sum + value, 0);

  const recommendation = (() => {
    if (breakdown.risk <= 10 || breakdown.feasibility <= 8) {
      return "needs_human_review";
    }
    if (total >= 60) {
      return "strong_candidate";
    }
    if (total >= 40) {
      return "candidate";
    }
    return "needs_clarification";
  })();

  return {
    total,
    breakdown,
    recommendation
  };
}

export function renderIdeaSelection(rankedIdeas) {
  const selected = rankedIdeas[0];
  const rows = rankedIdeas
    .map((idea, index) => `| ${index + 1} | ${idea.id} | ${idea.title} | ${idea.score} | ${idea.recommendation} |`)
    .join("\n");

  const breakdownRows = rankedIdeas
    .map((idea) => {
      const b = idea.scoreBreakdown;
      return `| ${idea.id} | ${b.completeness} | ${b.requirements} | ${b.demoFit} | ${b.feasibility} | ${b.risk} |`;
    })
    .join("\n");

  return `# Idea Selection

Status: generated

## Recommendation

Select **${selected.title}** (${selected.id}) for the Monday demo.

Reason: it scored highest against completeness, requirements, demo fit, feasibility, and risk.

## Ranking

| Rank | ID | Idea | Score | Recommendation |
| --- | --- | --- | --- | --- |
${rows}

## Score Breakdown

| ID | Completeness | Requirements | Demo Fit | Feasibility | Risk |
| --- | --- | --- | --- | --- | --- |
${breakdownRows}

## Rule

The selector chooses a demo candidate, not a final business decision. Human review can override the recommendation.
`;
}

export function renderSelectedBrief(idea) {
  const requirements = idea.requirements.length > 0
    ? idea.requirements
    : [
        "Generate a governed project package from this idea.",
        "Create PRD, backlog, risks, and verification artifacts.",
        "Block implementation until the technical plan is approved."
      ];

  return `# ${idea.title}

Problem: ${idea.problem ?? "ASSUMPTION: Problem requires product-intake clarification."}

Cel: ${idea.goal ?? "ASSUMPTION: Goal requires clarification."}

Uzytkownicy: ${idea.users ?? "ASSUMPTION: Target users require validation."}

Zakres MVP: ${idea.mvp ?? "ASSUMPTION: MVP scope requires clarification."}

Ograniczenia: ${idea.constraints ?? "ASSUMPTION: Constraints require clarification."}

## Wymagania

${requirements.map((requirement) => `- ${requirement}`).join("\n")}
`;
}

function selectedToJson(idea) {
  return {
    id: idea.id,
    title: idea.title,
    score: idea.score,
    score_breakdown: idea.scoreBreakdown,
    recommendation: idea.recommendation
  };
}

function feasibilityScore(text) {
  let score = 15;
  if (containsAny(text, ["production data", "customer data", "dane produkcyjne", "dane klientow", "dane klientów"])) {
    score -= 6;
  }
  if (containsAny(text, ["payment", "platnosci", "płatności", "insurance decision", "claim approval", "approval decision", "legal advice", "autonomous approval", "accepted or rejected"])) {
    score -= 5;
  }
  if (containsAny(text, ["autonomous", "automate claim", "customer outcomes"])) {
    score -= 4;
  }
  if (containsAny(text, ["no production", "bez danych produkcyjnych", "internal", "demo", "smoke test"])) {
    score += 4;
  }
  return clamp(score, 0, 20);
}

function riskScore(text) {
  let score = 15;
  if (containsAny(text, ["personal data", "dane osobowe", "health", "medical", "claims decision", "claim approval", "approval decision", "credit", "employment", "accepted or rejected", "customer outcomes"])) {
    score -= 7;
  }
  if (containsAny(text, ["autonomous", "automate claim", "recommend approval", "recommend whether"])) {
    score -= 5;
  }
  if (containsAny(text, ["human review", "approval", "privacy", "security", "blocked until"])) {
    score += 4;
  }
  return clamp(score, 0, 20);
}

function keywordScore(text, keywords, points, max) {
  const score = keywords.filter((keyword) => text.includes(keyword)).length * points;
  return Math.min(score, max);
}

function countPresent(values) {
  return values.filter((value) => typeof value === "string" && value.trim().length > 0).length;
}

function containsAny(text, keywords) {
  return keywords.some((keyword) => text.includes(keyword));
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getAnyField(text, labels) {
  for (const label of labels) {
    const value = getField(text, label);
    if (value) {
      return value;
    }
  }
  return undefined;
}

function getField(text, label) {
  const escaped = escapeRegExp(label);
  const pattern = new RegExp(`^${escaped}:\\s*(.+)$`, "im");
  return text.match(pattern)?.[1]?.trim();
}

function extractListAfterHeading(text, heading) {
  const lines = text.split("\n");
  const headingPattern = new RegExp(`^###?\\s+${escapeRegExp(heading)}\\s*$`, "i");
  const startIndex = lines.findIndex((line) => headingPattern.test(line.trim()));

  if (startIndex === -1) {
    return [];
  }

  const sectionLines = [];
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^###?\s+/.test(line.trim())) {
      break;
    }
    sectionLines.push(line);
  }

  return sectionLines
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, "").trim())
    .filter(Boolean);
}

function escapeRegExp(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
