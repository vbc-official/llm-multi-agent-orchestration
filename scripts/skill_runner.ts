import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
