#!/bin/bash
D="$(cd "$(dirname "$0")" && pwd)"
open -na "Google Chrome" --args --allow-file-access-from-files --user-data-dir="$TMPDIR/steptool-profile" "file://$D/index.html"
