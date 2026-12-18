#!/usr/bin/env python3
"""Python runner and input validator for llm-multi-agent-orchestration."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
