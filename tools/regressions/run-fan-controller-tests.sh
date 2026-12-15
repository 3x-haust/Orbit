#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
scratch=$(mktemp -d "${TMPDIR:-/tmp}/orbit-fan-controller.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
swiftc -parse-as-library Orbit/Modules/Fans/FanHelperProtocol.swift FanHelper/FanController.swift \
    tools/regressions/fan-controller-tests.swift -o "$scratch/fan-controller-tests"
"$scratch/fan-controller-tests"
