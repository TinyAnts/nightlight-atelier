# Nightlight Atelier

**Sponsor a night of rescue care. Keep a portrait.** A working fundraising demo for [PetFinder.my AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview), built by Raj.

[Open the app](https://pet.aivet.work/) · [Read the writeup](submission/Nightlight-Writeup.md) · [Run the Kaggle notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-mobile-ensemble) · [View the four flowcharts](submission/art/Nightlight-Flowcharts.pdf)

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

Run [edge.ipynb](research/edge.ipynb) on Kaggle CPU with the official competition input attached. For a local run with authorized data, use Python 3.13 and set NIGHTLIGHT_INPUT to the folder containing petfinder-adoption-prediction/train/train.csv. The optional Pawpularity table is checked separately. No raw records or training photographs are distributed here.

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
