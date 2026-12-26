# Deployment (GitHub Actions to Cloud Run)

Every push to `main` runs `.github/workflows/deploy.yml`: build, push image to Artifact Registry, deploy to Cloud Run. The new version is live when the workflow finishes.

## One-time GCP setup
1. Enable APIs: `run`, `artifactregistry`, `secretmanager`, `iamcredentials`.
2. Create an Artifact Registry Docker repo: `gcloud artifacts repositories create REPO --repository-format=docker --location=REGION`.
3. Store the key: `printf '%s' "$KEY" | gcloud secrets create GEMINI_API_KEY --data-file=-`.
4. Create a deployer service account with roles: Cloud Run Admin, Artifact Registry Writer, Service Account User, and (on the Cloud Run runtime service account) Secret Manager Secret Accessor.
5. Create a Workload Identity Pool and GitHub OIDC provider, restricted to `assertion.repository == 'Sadahaqtrust/FSSAI'`. Grant the deployer service account `roles/iam.workloadIdentityUser` for that repo's principal.

## GitHub settings (Settings > Secrets and variables > Actions)
Secrets:
- `GCP_WORKLOAD_IDENTITY_PROVIDER`: `projects/NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER`
- `GCP_SERVICE_ACCOUNT`: deployer service account email

Variables:
- `GCP_PROJECT_ID`, `GCP_REGION` (e.g. `asia-south1`), `CLOUD_RUN_SERVICE` (e.g. `fssai`), `ARTIFACT_REPO`
- `APP_URL`: `https://fssai.sadahaq.org`

## Domain mapping (once, after first deploy)
```
gcloud beta run domain-mappings create --service CLOUD_RUN_SERVICE --domain fssai.sadahaq.org --region REGION
```
Add the DNS record it prints (CNAME to `ghs.googlehosted.com.` for a subdomain) at the sadahaq.org DNS provider. The managed certificate takes a few minutes to a few hours.

## Notes
- If the app was previously deployed from AI Studio, use that service name to update it in place.
- `data/*.json` is written at runtime; Cloud Run's filesystem is ephemeral, so runtime edits reset on each deploy or instance restart.
- Run locally: `npm install && npm run dev`.
