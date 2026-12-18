# Multi-Agent Orchestration Patterns (Fan-Out, Supervisor, Pipeline) (Mô hình điều phối Multi-Agent: Fan-Out, Supervisor và Pipeline)

> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-multi-agent-orchestration` | **License:** MIT

- **EN:** Selects and implements production multi-agent architectures including sequential pipelines, parallel fan-out/fan-in, and supervisor-worker delegation with typed handoffs and failure isolation.
- **VI:** **Mô hình điều phối Multi-Agent: Fan-Out, Supervisor và Pipeline** - Lựa chọn và triển khai kiến trúc multi-agent production gồm pipeline tuần tự, fan-out/fan-in song song và mô hình supervisor-worker với bàn giao dữ liệu chuẩn hóa và cô lập lỗi.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Multi-Agent Orchestration Patterns (Fan-Out, Supervisor, Pipeline)** (**Mô hình điều phối Multi-Agent: Fan-Out, Supervisor và Pipeline**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- A single agent prompt or context window is overloaded by distinct responsibilities (research, coding, review, synthesis).
- Independent subtasks (analyzing 10 files or querying 5 sources) can run in parallel to cut wall-clock latency.
- Building a specialized workflow that requires explicit separation between generator and verifier roles.

**Sample Prompts (EN / VI):**
- *"Use `llm-multi-agent-orchestration` to execute Multi-Agent Orchestration Patterns (Fan-Out, Supervisor, Pipeline) for my current project."*
- *"Áp dụng skill `llm-multi-agent-orchestration` (Mô hình điều phối Multi-Agent: Fan-Out, Supervisor và Pipeline) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Multi-Agent Orchestration Patterns (Fan-Out, Supervisor, Pipeline)."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Do not add multiple agents when a single well-prompted agent with clean tools can solve the task faster and cheaper.
- Choose the simplest deterministic topology: Pipeline for staged transforms, Fan-Out/Map-Reduce for parallel slices, Supervisor for dynamic routing.
- Communicate between agents using concise, typed handoff schemas rather than forwarding raw multi-turn transcripts.
- Enforce global token, cost, and recursion budgets across the entire agent graph.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Task Decomposition** | Subtasks, dependencies between them, and whether subtasks can run concurrently. |
| **Handoff Contracts** | Exact JSON/Markdown artifacts each worker must produce for downstream consumers. |
| **Global Resource Budget** | Total wall-clock timeout, max parallel workers, and total token ceiling per user request. |
| **Failure Policy** | Whether partial worker failures degrade gracefully or abort the entire run. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Task Decomposition": "<Subtasks, dependencies between them, and whether>",
  "Handoff Contracts": "<Exact JSON/Markdown artifacts each worker must p>",
  "Global Resource Budget": "<Total wall-clock timeout, max parallel workers, >",
  "Failure Policy": "<Whether partial worker failures degrade graceful>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Justify Multi-Agent Split and Pick Topology
  - Verify that single-agent execution hits clear limits (context saturation, conflicting tool sets, or sequential latency).
  - Select one primary topology: Sequential Pipeline (A -> B -> C), Parallel Fan-Out + Aggregator, or Supervisor-Worker.

### Step 2: Define Typed Handoff Payloads
  - Create a strict schema for worker inputs (task slice, constraints, output format) and worker outputs (summary, structured findings, confidence, artifacts).
  - Strip irrelevant parent conversation history so each worker starts with a focused context.

### Step 3: Implement Orchestrator State and Parallelism
  - Maintain an explicit shared state object (run ID, step statuses, partial outputs, budget remaining) outside the LLM prompts.
  - Bound concurrent fan-out workers with a semaphore (for example, `max_concurrency = 5`) to respect provider rate limits.

### Step 4: Add Verification and Conflict Resolution
  - Route worker outputs through a deterministic validator or dedicated critic/aggregator step before finalizing.
  - Define tie-breaking rules when parallel workers return conflicting facts or recommendations.

### Step 5: Enforce Circuit Breakers and Trace Propagation
  - Propagate a single `trace_id` and decrementing `remaining_budget` across every sub-agent invocation.
  - Prevent circular delegation (A -> B -> A) via a visited-agent path or max delegation depth (`max_depth <= 3`).

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Delegation Depth Limit: Keep supervisor-to-worker nesting `<= 2` hops (`<= 3` max) to prevent exponential latency and compounding errors.
- Handoff Compression Rule: Summarize or structure worker outputs before passing them to the aggregator; never concatenate 5 full worker transcripts verbatim.
- Partial-Failure Rule: In fan-out pipelines, tag failed slices explicitly (`status: failed`) rather than letting silent omissions masquerade as complete coverage.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Building an unstructured 'group chat' of 5 agents talking in circles without a clear termination condition.
- [!] Passing the entire parent message history to every sub-agent, multiplying token costs and causing role confusion.
- [!] Launching unbounded parallel sub-agents that immediately trigger 429 rate-limit cascades.

### Verification Checklist
- [ ] Architecture diagram and topology rationale (Pipeline, Fan-Out, or Supervisor).
- [ ] Typed input/output handoff schemas for every agent role.
- [ ] Orchestrator state machine with concurrency cap, depth limit, and shared budget.
- [ ] End-to-end trace log and partial-failure test results.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/llm-multi-agent-orchestration.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\llm-multi-agent-orchestration` (Windows) or `~/.gemini/config/plugins/llm-multi-agent-orchestration` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/llm-multi-agent-orchestration/` into `.agents/skills/llm-multi-agent-orchestration` or `.claude/skills/llm-multi-agent-orchestration`.

### Repository Layout / Cấu trúc tệp
```text
llm-multi-agent-orchestration/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/llm-multi-agent-orchestration/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
