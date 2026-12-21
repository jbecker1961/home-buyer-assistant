#!/bin/sh
# Runs the app headlessly on macOS (no Node or browser needed): stubs the page, loads the app,
# clicks through every tab and checks the results. Usage: sh tests/run.sh
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
{
  cat tests/stubs.js
  sed 's/^export //' calc.js
  sed 's/^export //' learn.js
  cat tests/store-stub.js
  grep -v '^import ' app.js | sed -e 's/\$app/appRoot/g' -e 's/^start();$//'   # JXA reserves $
  cat tests/checks.js
} > "$T/run.js"
osascript -l JavaScript "$T/run.js" 2>&1
rm -rf "$T"
