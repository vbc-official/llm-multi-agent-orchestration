#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="182"
SKILL_SLUG="llm-multi-agent-orchestration"
REPO_URL="https://github.com/vbc-official/llm-multi-agent-orchestration.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Task Decomposition" "Subtasks, dependencies between them, and whether subtasks can run concurrently."
  printf '  - %s: %s\n' "Handoff Contracts" "Exact JSON/Markdown artifacts each worker must produce for downstream consumers."
  printf '  - %s: %s\n' "Global Resource Budget" "Total wall-clock timeout, max parallel workers, and total token ceiling per user request."
  printf '  - %s: %s\n' "Failure Policy" "Whether partial worker failures degrade gracefully or abort the entire run."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Architecture diagram and topology rationale (Pipeline, Fan-Out, or Supervisor)."
  printf '%s\n' "2. [ ] Typed input/output handoff schemas for every agent role."
  printf '%s\n' "3. [ ] Orchestrator state machine with concurrency cap, depth limit, and shared budget."
  printf '%s\n' "4. [ ] End-to-end trace log and partial-failure test results."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
