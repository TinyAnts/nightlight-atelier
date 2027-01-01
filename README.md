# Nightlight Atelier

**Until they find home, let them find you.** Sponsor a night of care. Keep a portrait. A working fundraising demo for [PetFinder.my AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview), built by Raj.

[Open the app](https://pet.aivet.work/) · [Final 2:53 walkthrough](https://youtu.be/nrNM-InedIE) · [Read the writeup](submission/Nightlight-Writeup.md) · [Run the Kaggle notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-mobile-ensemble) · [View the four flowcharts](submission/art/Nightlight-Flowcharts.pdf)

![Nightlight Atelier with Kiko and a rescue cat](submission/art/Nightlight-Cover.png)

## Try it in a minute

1. Open [Kiko’s calendar](https://pet.aivet.work/#care/kiko). Compare the reference image and painting. Select Thursday through Sunday in a fresh week.
2. Simulate an RM20 gift. Save the portrait and check the receipt. At the example fee, RM18.40 goes to care before matching.
3. Check the [sponsor dashboard](https://pet.aivet.work/#sponsor). In the [rescue lab](https://pet.aivet.work/#lab), add a dog and change its age to see how the spotlight responds.

Use fictional details only. All pictured pets are AI examples. Contributions, matches, fees and disbursements are simulated. No real money is processed. Guest weeks are separate until shared. Personal files stay in browser memory. Operators prepare rescue paintings externally.

## Run locally

Use Node.js 22.13+ with built-in SQLite. The app has no npm dependencies. Local data lives in memory until the process exits.

```sh
git clone https://github.com/TinyAnts/nightlight-atelier.git
cd nightlight-atelier
npm test
npm run build
node submission/source/check.mjs
npm run dev
```

Open http://127.0.0.1:5173/. The simulation runs 1,024 requests from 1,000 synthetic identities in four weeks. It checks 80 sponsored nights, RM368 after fees and RM100 in capped matching. This is a scenario, with no measured donor conversion.

### Who can do what

| Studio | Start here | Actions |
|---|---|---|
| Guest | [Your studio](https://pet.aivet.work/#history) | Test all three paths in your own browser week without creating an account. |
| Rescuer | Sign in → Rescuer | Choose a demo photo, add a pet, post an update or mark adoption. Update → Remove hides a pet from the public grid and stops gifts. Restore returns it with its history intact. |
| Supporter | Open a shared link → Sign in → Supporter | Pick open nights, simulate a gift and retrieve your receipt from My studio. A private key lets you return on another device. |
| Sponsor | Paste the key issued by the rescuer | Set the shared week’s match limit. Creating a separate sponsor account opens an independent practice budget. |

Use **Copy week link** for supporters. Only send the **Invite sponsor** key privately to the sponsor. Revoking removes budget access for that week. It preserves the ledger. Removed profiles stay in the demo records for accounting. Use fictional information only. The most recent 20 owned and 20 supported weeks appear in the studio.

## Reproduce the spotlight model

The app uses species, age band, sex, expected adult size and coat length. It estimates the probability of no recorded adoption within 30 days. It does not predict donations, medical urgency or a specific waiting time. Every fourth hour, the app rotates the spotlight among open profiles.

Run the [public edge notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-mobile-ensemble) on Kaggle CPU with the official competition input attached. For a local run with authorized data, use Python 3.13 and set NIGHTLIGHT_INPUT to the folder containing petfinder-adoption-prediction/train/train.csv. The optional Pawpularity table is checked separately. No raw records or training photographs are distributed here.

```sh
python -m pip install -r research/requirements-kaggle.txt
NIGHTLIGHT_INPUT=/path/to/inputs python research/edge.py
sha256sum spotlight.json web/spotlight.json
```

The script holds out whole rescuers in five folds, fits blend weights in three inner folds, then refits on the full cohort. In a historical replay with 20% featured and a quarter of slots randomized, 65.57% of featured profiles had no recorded adoption within 30 days, compared with 59.42% for the age and species baseline. The replay covers 11,565 single-animal profiles. See [the methods and limitations](submission/Nightlight-Writeup.md).

The final export covers all 672 supported combinations. The build verifies the shipped artifact against the recorded SHA-256 digest. The tests check lookup parity, permissions, matching caps, occupied nights, revocation and prepared artwork.

## Deployment

The web client runs in the browser. The Cloudflare Worker in `worker.mjs` serves the API and initializes the D1 schema on first use. To deploy your own copy, create a D1 database, replace the placeholder ID in `wrangler.jsonc`, check the Worker name and run `npm run deploy` in your own Cloudflare account. The sample configuration uses a workers.dev hostname. Keep all keys, account configuration and intake records outside this repository.

[Gallery](https://pet.aivet.work/#gallery) · [Screens and diagrams](submission/art) · [Application structure](submission/art/01-App-Structure.png)

## Prepare a new rescue portrait

The operator selects a photo with public display permission, makes one AI painting externally, checks the face, ears and markings, then publishes the pair once. This is a trusted repository operation. The guest gallery and rescuer accounts cannot upload arbitrary files to the public site. Use fictional demonstration material for the competition. Never commit unreviewed sources, identifying backgrounds or intake records.

From the repository root with ImageMagick installed, run the following. On an ImageMagick 7 installation, set MAGICK=magick.

```sh
node studio/publish.mjs cat private-input/reference.jpg private-input/painting.png --approved-public
npm test
npm run build
npm run dev
```

Choose cat or dog. Check the portrait crop in the Add a pet form. The script strips metadata, exports two WebPs, adds a species-specific catalog ID and refreshes the app cache version. The short edges must reach 480 pixels for the source and 1,000 for the portrait. Review the changes, then commit the two exported assets and updated application files. Deploy your reviewed copy separately. The files are public on the site and persist in repository history. Archiving a listing does not retract the images. Pick the new pair in the rescue lab and publish the fictional profile. A qualifying simulated gift includes the operator artwork. The separate personal portrait studio stays local.

The optional adapter in `studio/portrait.mjs` is an isolated example covered by a mock test. The live checkout makes no paid generation requests.

## Nightlight v2 preview

This iteration adds a bilingual English/Bahasa Melayu interface for core navigation, rescue calendars and common actions. Artwork names and rescue-authored notes stay in their original language; some explanatory passages remain in English pending native-speaker review.

- A rescue journey shows the current calendar, saved operator notes with their approved photos, and the supporter's own contribution history. No synthetic milestones are inserted automatically.
- Each simulated receipt can become a local 1920 × 1320 PNG keepsake with an optional dedication. No dedication is submitted to the server. Existing portrait downloads and home-print layouts remain available.
- Monthly pledges are manual simulations in the current shared week. Each cycle needs confirmation and available nights; a full calendar pauses further cycles. The donor can opt into transfer after adoption or removal, and must explicitly confirm a replacement animal. No scheduled billing, actual money or automatic resets.
- The room's ledger lists anonymous simulated gifts, fees and matching amounts. Sharing the public ledger link exposes the demo room, not access keys or private donor records.
- The optional [supporter study](web/study/index.html) assigns consenting adults to care-only or portrait-offer scenarios and records one anonymous response per browser. The [study protocol](research/user-study.md) explains analysis and limitations. No responses or test outcomes are seeded in production.

Run `npm test`, `npm run build` and `node submission/source/check.mjs`. User-study results must come from voluntarily submitted real responses. Do not describe a hypothetical pledge as a settled gift.

## Research and trust improvements
The current browser champion uses CatBoost, LightGBM, XGBoost, Extra Trees and logistic regression, blended using inner rescuer-grouped predictions. The compact lookup has zero per-request inference expense. It forecasts the historical no-recorded-adoption-by-day-30 label only.

The new source adds an active-listing catalogue-photo guard, a local SHA-256/dHash review of previously published intake photos, ledger arithmetic reconciliation, explicit fee/match totals, and direct access to eligible paired rescue artwork. The fingerprint review is heuristic and does not authenticate a shelter. The ledger checks consistency, not settlement. No real money is processed.

[Challenger benchmark and independent shelter pilot protocol](research/next-validation.md) includes reproducible local evaluation of text and optional frozen DINOv2 image features on the official adoption labels. The text challenger completed on the official data: AUC 0.6685 versus 0.6647 for the edge blend. [Public notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-text-challenger-benchmark) · [aggregate results](research/2027-01-01-text-challenger.json). The browser model remains unchanged because the incremental gain is small and additional text introduces serving and privacy requirements. The DINOv2 multimodal experiment also completed successfully (22m 52s on Kaggle GPU T4 x2; 97.97% image coverage in the eligible cohort). Frozen visual features, word/character text and the edge models yield ROC-AUC 0.6943, Brier 0.2215 and featured share 69.67%. [Public notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-dinov2-multimodal-challenger?scriptVersionId=391425551) · [aggregate results](research/2027-01-01-dinov2-challenger.json). The richer structured ensemble has slightly better Brier and spotlight enrichment. Neither challenger is deployed; these are exploratory results on the same historical grouped folds, not evidence of fundraising uplift or a global state-of-the-art claim.

A separate `research/structured_challenger.py` benchmark evaluates a richer set of official structured fields with CatBoost, LightGBM and XGBoost on identical nested rescuer-grouped folds. It completed successfully: combined ROC-AUC 0.6934, Brier 0.2209 and featured share 70.25%. [Public notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-structured-challenger) · [aggregate results](research/2027-01-01-structured-challenger.json). It is not part of production ranking pending new inputs, fairness and serving review.

[Visual model comparison and evidence](https://pet.aivet.work/research/) · [Independent shelter pilot](https://pet.aivet.work/pilot/index.html) is a separate voluntary fixed-choice task study for adult rescuers, shelter staff, veterinary professionals and volunteers. It uses fictional demo tasks and anonymous browser-key responses; no names, contact details or actual payments. Response withdrawal and a five-response threshold for released aggregates are implemented. The original supporter randomized study is unchanged. The pilot has no recruited participants yet; self-reported roles are not independently verified.
