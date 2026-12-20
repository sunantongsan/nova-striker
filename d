#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
git show ae93d4c88848fa4c8b195cdb0f2c2d88038ae355:.github/setup-duck-play.sh | bash -s -- nova-login-512211
