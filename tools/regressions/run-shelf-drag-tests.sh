#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
if [[ $# -ne 2 ]]; then
    echo "Usage: $0 <Debug products directory> <scratch directory>" >&2
    exit 2
fi
products=$(cd "$1" && pwd)
mkdir -p "$2"
output=$(cd "$2" && pwd)
library="$products/Orbit.app/Contents/MacOS"
swiftc -parse-as-library -I "$products" -F "$products" \
    -Xlinker -rpath -Xlinker "$library" "$library/Orbit.debug.dylib" \
    tools/regressions/shelf-drag-tests.swift -o "$output/shelf-drag-tests"
"$output/shelf-drag-tests"
