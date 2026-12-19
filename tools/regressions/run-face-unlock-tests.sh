#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
scratch=$(mktemp -d "${TMPDIR:-/tmp}/orbit-face-unlock-tests.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
swiftc -parse-as-library \
    Orbit/Modules/AppLock/LockScreenScanTiming.swift \
    Orbit/Modules/AppLock/FaceMatchProgress.swift \
    tools/regressions/face-unlock-tests.swift -o "$scratch/face-unlock-tests"
"$scratch/face-unlock-tests"
