# Pactwise

**A contract and cash-flow advisor for freelancers in India**

A client offers ₹75,000 for a project and pays ₹30,000 upfront. The contract ties the remaining payment to approval, with no deadline for giving that approval. What should the freelancer clarify? And what happens if ₹45,000 arrives a month late?

Pactwise puts the agreement, receipts and a possible counteroffer in the same workspace. Select a flagged clause to see the exact wording. Compare the unpaid balance with day-to-day expenses, then test a different payment schedule. You can download a proposal for discussion without changing a single receipt.

The app runs with **no paid services or API keys** in guided mode. Optional language-model generation is available on the server.

[Deploy this repository](#deploy-to-vercel) · [Try the demo](#try-the-two-minute-demo) · [Read the methodology](docs/METHOD.md)

## Run locally

Use a current Node.js 22 LTS release (22.13 or later) or Node.js 24 with npm.

```sh
git clone https://github.com/Mukul5125/Pactwise-Freelance-workspace.git
cd Pactwise-Freelance-workspace
npm ci
npm run dev
```

Open the local URL printed by Vite. Both development and preview serve the web app and the API. The first visit loads 12 fictional contracts. Open **Settings → Start empty workspace** to replace the sample data after testing. A second click confirms replacement.

## What makes this project different

Most of the work happens between finding a clause and deciding what to ask the client. Pactwise keeps that step measurable. A reviewer can inspect the wording that triggered a warning, check the ledger, model a delay and propose a split that preserves the total fee. The calculation never converts a model score into a rupee loss.

This is a project design contribution. Establishing research novelty would require a literature review, comparisons with existing products and independent evaluation.

## Try the two-minute demo

1. Open **Layers** under Recent contracts. Find the 60-day payment window and the approval condition. Both point to the same passage.
2. Choose **Ask advisor** and ask “Who owns the final work?” Expand the contract evidence and the Copyright Act reference. Ask “How much is still unpaid?” to see the ledger.
3. Open **Cash simulator** and choose Layers. Keep ₹30,000 cash, ₹45,000 expenses per 30 days and a 30-day delay. The invoice is already overdue, so the comparison starts today.
4. Change the proposed upfront share to 30%. Compare the two shortfalls and download the proposed payment schedule.
5. In **Payments**, open Layers and record a sample receipt. Return to Overview to see the new totals. You can remove that receipt or restore all examples from Settings.

| Sample scenario | Wait for payment | Collect 30% of the open balance now |
| --- | ---: | ---: |
| Initial cash | ₹30,000 | ₹30,000 |
| Collected today | ₹0 | ₹13,500 |
| Expenses over 30 days | ₹45,000 | ₹45,000 |
| Cash shortfall before the later receipt | ₹15,000 | ₹1,500 |
| Later receipt | ₹45,000 | ₹31,500 |
| Cash after both receipts | ₹30,000 | ₹30,000 |

The proposal closes ₹13,500 of the temporary gap. It leaves the fee and ending cash unchanged. The comparison assumes full collection, uniform spending and no other flows.

## Features

- **Overview** shows contracted value, recorded receipts, open balances and overdue amounts. Hover or focus a point to inspect monthly totals. Change the chart range to 3, 6 or 12 months.
- **Contracts** accepts pasted English text, TXT or selectable-text PDF. You enter the contract value and dates. Import reads at most 35 pages and 8 MB. Review supports up to 30,000 characters and 400 passages. Scanned documents need OCR first.
- **Payments** records partial receipts, validates dates and amounts, and exports the filtered ledger to CSV. The bell lists overdue payments and those due within seven days.
- **Review** highlights six patterns and links each to an original passage. Download the evidence and discussion prompts as plain text.
- **Ask advisor** retrieves passages from one selected agreement and a curated set of Indian legal summaries. Answers show source IDs and links. Each question stands alone.
- **Cash simulator** compares delayed collection against collecting some of the remaining fee now. Downloading a proposal never contacts the client.
- **Source library** links to the official material behind the summaries.

## Deploy to Vercel

The repository includes a Vite frontend and a TypeScript function in `api/advisor.ts`. Use the directory containing `package.json` as the project root. Import the full source project so Vercel can also build the function.

### Connect this GitHub repository

1. Open [Vercel New Project](https://vercel.com/new) and import [Mukul5125/Pactwise-Freelance-workspace](https://github.com/Mukul5125/Pactwise-Freelance-workspace). Select the `main` branch for production.
2. Keep **Vite** as the framework, the repository root as the root directory, **npm run build** as the build command and **dist** as the output directory. Use Node.js 22 or 24.
3. Leave environment variables blank for guided mode. Choose **Deploy**.
4. Visit `/api/advisor` on your deployment. A fresh guided installation returns `{"ai":false}`. Ask a sample question and verify its citations.

For a separate copy, the button below starts a new Vercel project by cloning the source.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FMukul5125%2FPactwise-Freelance-workspace&project-name=pactwise-freelance-workspace&repository-name=pactwise-workspace)

### Direct deployment

From the project root, run the following commands and follow the Vercel sign-in and project prompts.

```sh
npx vercel
npx vercel --prod
```

The first command creates a preview. Run the second when ready to publish. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) and [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js).

## Optional language-model generation

Guided mode produces extractive, template-based answers with evidence IDs. For generative RAG, set the following **server-side** variables in Vercel and redeploy.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Private API key for the OpenAI Responses API |
| `ADVISOR_ACCESS_CODE` | Long random private access code for the paid feature. Use a different value from the API key. |
| `OPENAI_MODEL` | Optional model ID. Defaults to `gpt-4.1-mini`. |

For local testing, export the variables in the shell before running npm. With Node.js 22 or later you can also copy `.env.example` to `.env.local`, fill it in and run `node --env-file=.env.local node_modules/vite/bin/vite.js`. Never use a `VITE_` prefix for secrets.

When configured, Ask advisor offers a per-request opt-in and a field for the access code. The provider receives the question and retrieved evidence, which can contain personal or financial information. The request uses `store: false`. Provider data policies and fees still apply. Invalid citation IDs, failed calls and timeouts trigger a labelled guided fallback. Citation IDs cannot guarantee factual accuracy. The included provider test uses a mock and does not make paid calls.

## Architecture and evaluation

| Piece | Implementation |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, custom SVG charts, Lucide icons, locally bundled Inter |
| API | Standard Request and Response handler with Zod input validation and no-store responses |
| Clause ML | Multinomial Naive Bayes trained on 72 original labelled sentences with six topic classes |
| Retrieval | Topic hints and BM25 ranking over contract passages, with curated legal summaries selected by topic and question |
| Generation | Guided assembly with direct quotes, ledger arithmetic and next questions. Optional LLM synthesis over retrieved evidence |
| Financial model | Deterministic INR arithmetic, dated receipts and cash scenarios |
| Storage | Single-user, browser-local records. The server processes one submitted contract per request and has no database. |

```sh
npm run check
npm run evaluate
npm run verify:api
npm run build
npm run preview
```

The API smoke test bundles the function for Node.js in memory and sends an example request directly to its exported handler. The automated suite covers API validation, citation boundaries, classification, receipts, calendar boundaries and conservation of the fee under split payments. The evaluation script prints a confusion matrix, accuracy, macro F1 and first-passage retrieval matches.

| Small author-written check | Result |
| --- | ---: |
| Topic classification | 27 / 30 |
| Macro F1 across the six topics | 0.897 |
| First contract passage matched on demo questions | 10 / 10 |

These are development checks on short English examples written for this project. They do not measure legal correctness, performance on real contracts, or a language model’s reliability. The ten retrieval questions use two demo contracts. See [Method and limitations](docs/METHOD.md) for assumptions and a stronger evaluation plan.

## Repository map

| Path | Responsibility |
| --- | --- |
| `src/main.tsx`, `src/ui.tsx` | Workspace, navigation, status cards and chart |
| `src/dialogs.tsx`, `src/pages.tsx` | Import, review, receipts, advisor, scenarios and references |
| `src/core.ts`, `src/demo.ts` | Shared schemas, dates, calculations and fictional data |
| `server/training.ts`, `server/model.ts` | Labelled data, trained topic model and explicit review rules |
| `server/retrieve.ts`, `server/sources.ts` | Ranking, guided answers and official source notes |
| `api/advisor.ts` | Vercel endpoint and optional model adapter |
| `tests/`, `scripts/evaluate.ts` | Regression tests and evaluation |
| `.github/workflows/ci.yml` | Install, type-check, test, evaluate and build on GitHub |

## Privacy and scope

This is an educational prototype for Indian freelance service agreements. Try fictional or redacted records. Verify every date, extracted paragraph and conclusion with the original document and seek qualified legal or financial advice for consequential decisions.

The source file is read in the browser. Saving a contract and asking a question send the selected record, including extracted text and ledger entries, to the application server. Application code does not store submitted records on that server. Browser storage is unencrypted, device-specific and limited by browser quota. Removing site data deletes the records. Exported files may include sensitive text. Keep them private.

The application has no account isolation on a shared device, cloud backup, multi-currency handling or automated bank integration. It models one due date per agreement and whole rupees. Use a private deployment with real authentication, request quotas, encrypted storage and a retention policy before handling confidential client information. A shared access code is only a demo safeguard for optional API spending.
