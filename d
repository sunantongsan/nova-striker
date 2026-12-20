#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c <<'HASH'
4bb74a4e912f2320e97aa56b087b503af616baf5f951d2ecfb7028bfcf7520ce  .github/setup-duck-play.sh
HASH
exec bash .github/setup-duck-play.sh nova-login-512211
