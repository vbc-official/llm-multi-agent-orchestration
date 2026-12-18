#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
  "id": "182",
  "slug": "llm-multi-agent-orchestration",
  "title": "Multi-Agent Orchestration Patterns (Fan-Out, Supervisor, Pipeline)",
  "description": "Selects and implements production multi-agent architectures including sequential pipelines, parallel fan-out/fan-in, and supervisor-worker delegation with typed handoffs and failure isolation.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Task Decomposition",
      "detail": "Subtasks, dependencies between them, and whether subtasks can run concurrently."
    },
    {
      "field": "Handoff Contracts",
      "detail": "Exact JSON/Markdown artifacts each worker must produce for downstream consumers."
    },
    {
      "field": "Global Resource Budget",
      "detail": "Total wall-clock timeout, max parallel workers, and total token ceiling per user request."
    },
    {
      "field": "Failure Policy",
      "detail": "Whether partial worker failures degrade gracefully or abort the entire run."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Justify Multi-Agent Split and Pick Topology",
      "actions": [
        "Verify that single-agent execution hits clear limits (context saturation, conflicting tool sets, or sequential latency).",
        "Select one primary topology: Sequential Pipeline (A -> B -> C), Parallel Fan-Out + Aggregator, or Supervisor-Worker."
      ]
    },
    {
      "stepTitle": "Define Typed Handoff Payloads",
      "actions": [
        "Create a strict schema for worker inputs (task slice, constraints, output format) and worker outputs (summary, structured findings, confidence, artifacts).",
        "Strip irrelevant parent conversation history so each worker starts with a focused context."
      ]
    },
    {
      "stepTitle": "Implement Orchestrator State and Parallelism",
      "actions": [
        "Maintain an explicit shared state object (run ID, step statuses, partial outputs, budget remaining) outside the LLM prompts.",
        "Bound concurrent fan-out workers with a semaphore (for example, `max_concurrency = 5`) to respect provider rate limits."
      ]
    },
    {
      "stepTitle": "Add Verification and Conflict Resolution",
      "actions": [
        "Route worker outputs through a deterministic validator or dedicated critic/aggregator step before finalizing.",
        "Define tie-breaking rules when parallel workers return conflicting facts or recommendations."
      ]
    },
    {
      "stepTitle": "Enforce Circuit Breakers and Trace Propagation",
      "actions": [
        "Propagate a single `trace_id` and decrementing `remaining_budget` across every sub-agent invocation.",
        "Prevent circular delegation (A -> B -> A) via a visited-agent path or max delegation depth (`max_depth <= 3`)."
      ]
    }
  ],
  "rules": [
    "Delegation Depth Limit: Keep supervisor-to-worker nesting `<= 2` hops (`<= 3` max) to prevent exponential latency and compounding errors.",
    "Handoff Compression Rule: Summarize or structure worker outputs before passing them to the aggregator; never concatenate 5 full worker transcripts verbatim.",
    "Partial-Failure Rule: In fan-out pipelines, tag failed slices explicitly (`status: failed`) rather than letting silent omissions masquerade as complete coverage."
  ],
  "pitfalls": [
    "Building an unstructured 'group chat' of 5 agents talking in circles without a clear termination condition.",
    "Passing the entire parent message history to every sub-agent, multiplying token costs and causing role confusion.",
    "Launching unbounded parallel sub-agents that immediately trigger 429 rate-limit cascades."
  ],
  "checklist": [
    "Architecture diagram and topology rationale (Pipeline, Fan-Out, or Supervisor).",
    "Typed input/output handoff schemas for every agent role.",
    "Orchestrator state machine with concurrency cap, depth limit, and shared budget.",
    "End-to-end trace log and partial-failure test results."
  ]
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
