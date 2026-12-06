#!/bin/bash
D="$(cd "$(dirname "$0")" && pwd)"
open -na "Google Chrome" --args --allow-file-access-from-files --user-data-dir="$HOME/Library/Application Support/StepToolProfile" "file://$D/index.html"
