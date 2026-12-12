# How Pactwise works

## Project question

Can a freelancer follow an answer back to a clause, reconcile the money still due and compare a payment proposal without changing the ledger?

The useful unit is one agreement and its related receipts. Keeping that boundary prevents the advisor from bringing a different client’s terms into an answer. A user enters the fee and date after reading the contract. The app does not turn “within 30 days of approval” into a calendar deadline without knowing when approval occurred.

## Request flow

1. PDF.js extracts selectable text on the device. The user can correct it or paste an excerpt. The API validates the form, checks chronology and bounds and splits the text at paragraph and sentence boundaries, with a maximum passage length of 650 characters.
2. A multinomial Naive Bayes model labels passages as payment, ownership, cancellation, scope, liability or other. Training runs in memory when the module loads. Each class has 12 labelled sentences. The vocabulary uses lowercased English tokens with stop-word removal and light plural normalization. The model adds log likelihoods with smoothing of 0.35. Unknown words are ignored. Empty evidence or a small score margin yields “other”.
3. Six explicit patterns highlight long payment windows, approval conditions, early rights transfers, open-ended revisions, cancellation terms and uncapped liability. Each produces a question and a passage ID. A single passage can trigger several prompts. A match cannot establish illegality or the probability of loss.
4. The advisor recognises supported topics with question cues. Candidate passages are ranked with BM25 using k1 = 1.2 and b = 0.75, a same-topic bonus and extra weight for exact query words. Up to two relevant passages can be returned. A general review instead uses the first three matched prompts. Out-of-scope questions receive an abstention.
5. Legal summaries are selected by topic. The MSME note requires a relevant question and explicitly raises eligibility. The ledger is calculated separately and marked F1. C identifiers refer to the submitted text. L identifiers refer to summaries with links to official sources. They are local reference labels, not official clause numbers.
6. Guided mode assembles quotes, calculations, sources and a suggested question. With explicit opt-in, the server can use a language model to synthesize the retrieved evidence. It checks returned citation identifiers and falls back when validation fails. A valid citation does not prove that a sentence follows from it.

## Financial calculations

For a fee V and dated receipts R, the open balance B equals V minus the sum of R. Overdue is the open balance of contracts whose due date is earlier than today in India. It is a subset of outstanding. The overview chart groups contracted value by start month and receipts by payment month. The smaller trends use month-end totals and the current snapshot.

The simulator starts with cash C and expenses E over 30 days. Let w be the nonnegative number of days until the entered due date and d be the additional delay. The baseline shortfall immediately before collection is max(0, E × (w + d) / 30 − C). A proposed upfront fraction p moves round(B × p) to today and subtracts exactly that amount from the later receipt. The closing cash remains C + B − E × (w + d) / 30. Values are displayed to the nearest rupee. An overdue invoice uses w = 0. Any delay already experienced belongs to the baseline cash position.

This is a single-payment stress test. It assumes full collection and no other cash flows. The gap measures funding required before collection and cannot establish a recoverable loss.

## Reproduce a request

Run the app, then issue a POST request to the local address printed by Vite, usually the one below.

```sh
curl http://localhost:5173/api/advisor \
  -H 'Content-Type: application/json' \
  -d '{"action":"ask","question":"Who owns the final files?","contract":{"id":"demo","client":"Example Studio","title":"Logo","text":"Copyright transfers to the client after full payment.","created":"2025-01-01","due":"2025-01-31","value":50000,"receipts":[]}}'
```

Use action `review` with the same contract to retrieve flags and passages. For an optional paid request, the UI includes `useAI: true` and a bearer access code. The server never sends the private API key to the browser.

## Evaluation limits and next experiment

The 30 classification sentences are disjoint from training by exact text. They share author and style with the training corpus. Three errors occurred in cancellation and scope, where short wording can overlap with payment or generic vocabulary. The retrieval check uses ten hand-labelled questions about two sample agreements.

A better experiment would use appropriately licensed, independently annotated agreements, split by document and client. Compare lexical retrieval alone against lexical retrieval with the classifier. Report per-class precision and recall, macro F1, recall at three, unsupported-answer rate and citation accuracy. Have an Indian legal professional review the source summaries and assess misleading omissions. Independently reconcile financial scenarios against a spreadsheet, including overpayments, leap days, late receipts and multiple milestones.

## Source register

The app uses short project-written summaries of the following primary materials. The source list is static. Check for amendments, exceptions and transaction-specific conditions before use.

- [Indian Contract Act, 1872](https://www.indiacode.nic.in/bitstream/123456789/2187/2/A187209.pdf) covers performance in §37, agreed changes in §62, breach in §73 and stipulated compensation in §74.
- [Copyright Act, 1957, Chapter IV](https://www.copyright.gov.in/Copyright_Act_1957/chapter_iv.html) covers assignment in §§18–19.
- [Ministry of MSME guidelines on delayed payments, page 12](https://odr.msme.gov.in/assets/pdf/MSE_Scheme_on_ODR_for_Delayed_Payment_Guidelines.pdf#page=12) discuss qualifying micro and small suppliers, acceptance and written payment periods.

The payments page never calculates statutory interest or assumes a freelancer qualifies for an MSME remedy.
