# CI/CD Pipeline (GitHub Actions + Vercel)

This repository uses GitHub Actions for continuous integration and Vercel CLI (`--prebuilt`) deployments with a two-environment branching strategy:

- **`main`** → **Production** (Vercel Production environment)
- **`staging`** → **Staging** (Vercel Preview environment scoped to the `staging` branch + optional custom alias)
- **`feat/*` / `fix/*` PRs** → **CI Quality Gates** (TypeScript, ESLint, Vitest, and Next.js build verification)

---

## Branching & Promotion Flow

```text
feat/<slug> ──(PR + CI)──▶ staging ──(Auto-deploy to Vercel Staging)
                                │
                          Verify in Staging
                                │
                           (PR + CI)
                                ▼
                              main ──(Auto-deploy to Vercel Production)
```

1. Create a feature or fix branch off `staging` (or `main` for hotfixes):
   ```bash
   git checkout staging
   git pull origin staging
   git checkout -b feat/my-feature
   ```
2. Open a Pull Request into **`staging`**. `.github/workflows/ci.yml` runs automatically:
   - `npx tsc --noEmit`
   - `npm run lint`
   - `npm test`
   - `npm run build`
3. Merge into **`staging`** once CI passes. `.github/workflows/deploy-staging.yml` re-verifies CI and deploys the prebuilt app to Vercel Staging.
4. After testing on Staging, open a Pull Request from **`staging` → `main`**.
5. Merge into **`main`**. `.github/workflows/deploy-production.yml` re-verifies CI and deploys the prebuilt app to Vercel Production.

---

## Workflows

| Workflow | File | Trigger | Purpose |
| :--- | :--- | :--- | :--- |
| **CI** | `.github/workflows/ci.yml` | PRs to `main` & `staging`, `workflow_call`, manual | Runs TypeScript check, ESLint, Vitest, and `next build` |
| **Deploy Staging** | `.github/workflows/deploy-staging.yml` | Push to `staging`, manual | Runs CI, then deploys prebuilt artifacts to Vercel Preview (`staging` branch) |
| **Deploy Production** | `.github/workflows/deploy-production.yml` | Push to `main`, manual | Runs CI, then deploys prebuilt artifacts to Vercel Production |

---

## One-Time Setup Checklist

> **Zero-Secret Mode (Default):** If your repo is already connected to Vercel via Vercel's native Git integration, **no GitHub secrets are required**. GitHub Actions runs all CI checks (`tsc`, `eslint`, `vitest`, `next build`) and stays green while Vercel deploys `staging` (Preview) and `main` (Production) automatically. Only complete Steps 1–2 below if you want GitHub Actions to run `vercel deploy --prebuilt` directly.

### 1. (Optional) Get Your Vercel IDs and Token

Run once locally in the project root:

```bash
npx vercel link
```

This creates `.vercel/project.json` (gitignored) containing `orgId` and `projectId`.
Create a Vercel access token at **Vercel Dashboard → Account Settings → Tokens**.

### 2. Add GitHub Repository Secrets

In **GitHub → Settings → Secrets and variables → Actions → Secrets**, add:

| Secret | Value |
| :--- | :--- |
| `VERCEL_TOKEN` | Personal or team access token from Vercel |
| `VERCEL_ORG_ID` | `orgId` from `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | `projectId` from `.vercel/project.json` |

### 3. (Optional) Add GitHub Repository Variables

In **GitHub → Settings → Secrets and variables → Actions → Variables**, you can optionally add:

| Variable | Purpose |
| :--- | :--- |
| `VERCEL_STAGING_ALIAS` | Fixed staging domain (e.g. `workslop-staging.vercel.app` or `staging.yourdomain.com`) assigned automatically on every `staging` deploy |
| `NEXT_PUBLIC_SUPABASE_URL` | Used during PR `next build` verification (defaults to a safe placeholder if unset) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Used during PR `next build` verification (defaults to a safe placeholder if unset) |

### 4. Configure GitHub Environments & Branch Protection (Recommended)

- **Environments** (**Settings → Environments**):
  - Create `staging` and `production` environments.
  - Optionally enable **Required reviewers** on `production` for manual approval before production deploys.
- **Branch Protection** (**Settings → Branches**):
  - Protect `main` and `staging`: require Pull Requests before merging and require the `Typecheck, Lint & Unit Tests` and `Next.js Production Build` status checks to pass.

### 5. Prevent Duplicate Vercel Auto-Deploys (After Secrets Are Added)

Once the GitHub secrets above are configured and GitHub Actions deploys are working, you can disable Vercel's built-in Git auto-deploy so every deployment is strictly gated by GitHub Actions CI. Add this to `vercel.json`:

```json
{
  "git": {
    "deploymentEnabled": {
      "main": false,
      "staging": false
    }
  }
}
```

### 6. Push the `staging` Branch to GitHub

```bash
git push -u origin main
git push -u origin staging
```
