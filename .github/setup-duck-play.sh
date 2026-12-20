#!/usr/bin/env bash
# One-time owner setup in Google Cloud Shell. No service account keys.
set -euo pipefail
project="${1:?Pass the Google Cloud project ID}"
[[ "$project" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || exit 2
gc() { gcloud --project="$project" "$@"; }
number=$(gc projects describe "$project" --format='value(projectNumber)')
[[ "$number" =~ ^[0-9]+$ ]]
sa="duck-play-release@$project.iam.gserviceaccount.com"
pool="projects/$number/locations/global/workloadIdentityPools/duck-play"
condition="assertion.repository_owner_id=='104156645' && assertion.repository_id=='1412643259' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='sunantongsan/nova-striker/.github/workflows/duck-play.yml@refs/heads/main' && assertion.event_name=='workflow_dispatch'"
printf 'Project %s (%s)\nCreate %s and a dedicated workload identity pool for the manual Duck Clans workflow. No Play permissions or releases are granted by this script.\n' "$project" "$number" "$sa"
gc services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com androidpublisher.googleapis.com
# Fail closed if there is a pre-existing service account or pool with the same name.
gc iam service-accounts create duck-play-release --display-name="Duck Clans manual Play release"
gc iam workload-identity-pools create duck-play --location=global --display-name="Duck Clans GitHub Actions"
gc iam workload-identity-pools providers create-oidc github --location=global \
  --workload-identity-pool=duck-play --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
  --attribute-condition="$condition"
gc iam service-accounts add-iam-policy-binding "$sa" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/1412643259" --condition=None
printf '\nDUCK_PLAY_PROVIDER=%s/providers/github\nDUCK_PLAY_ACCOUNT=%s\n' "$pool" "$sa"
