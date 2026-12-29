#!/usr/bin/env bash
# Every required check. Runs them all even if one fails, then exits non-zero if any did.
# CI runs this script, so local and CI checks stay the same.

cd "$(dirname "$0")/.." || exit 1

failed=()
results=()

run() {
  local name=$1
  shift
  echo "==> $name"
  if "$@"; then
    results+=("PASS  $name")
  else
    results+=("FAIL  $name")
    failed+=("$name")
  fi
}

run "typegen" npx next typegen
run "typecheck" npm run typecheck
run "lint" npm run lint
run "test" npm run test

echo
printf '%s\n' "${results[@]}"

if [ ${#failed[@]} -gt 0 ]; then
  echo "${#failed[@]} check(s) failed"
  exit 1
fi
echo "All checks passed"
