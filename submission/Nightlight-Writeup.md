# Nightlight Atelier | Sponsor a night, keep a portrait

Kiko has three nights covered and four left. Someone who cannot adopt him can still finish his week for RM20. His calendar fills, the supporter gets a digital painting and the rescue can see the gift and sponsor match separately.

I built [Nightlight Atelier](https://pet.aivet.work/) around a question that comes up before anyone gives money. With a screen full of animals and space to feature just one, who gets seen first?

## Try the working demo

1. Open [Kiko’s calendar](https://pet.aivet.work/#care/kiko). Drag the divider to compare his photograph with his portrait. In a fresh week, select Thursday through Sunday, simulate the gift and download *Candlelight*. If those nights are taken, start a new week in the rescue lab.
2. Open the [sponsor dashboard](https://pet.aivet.work/#sponsor). Check the total, reduce the remaining budget and try a second gift. Only the unused match can be released.
3. In [Add a pet](https://pet.aivet.work/#profile), use a male, medium-sized, short-haired dog. Change only the age from 2 to 36 months. The estimate changes from 38.3% to 68.1%. Against the eight initial profiles, the proposed rank moves from eighth to third before rotation. Add the profile, post a care note or mark it adopted.

Guests can try all three roles in their own week. A signed-in rescuer can share a supporter link and issue a separate, revocable key for a sponsor. The supporter can revisit their own receipts. These are demo credentials. They do not verify a rescue’s identity.

## What one night buys

A night is an RM5 contribution unit toward a pooled care fund. An actual night of boarding may cost more. Several people can share one animal’s week. A gift covering four or more nights, or finishing the week, unlocks a portrait. A single seven-night gift unlocks the available set. Adoption closes future gifts. Prior contributions stay with the care fund.

The operator prepares a painting once per rescue, checks the markings against an approved reference, then publishes the pair through the project repository. Staff select it in the rescue form. The gallery also offers twelve digital examples and frame previews. Supporters can import personal artwork prepared in an external editor. Personal files remain in browser memory. The application generates no paid image requests during checkout.

All pictured animals are fictional AI examples. The examples were checked visually for recognizable markings, framing and legibility. Independent owner ratings, willingness to pay and printing costs remain unmeasured.

## A model for the first place on the page

I used the official PetFinder.my adoption training data. Of 14,993 listings, the analysis retained 11,565 supported single-animal records from 4,305 rescuers. In 5,632 cases, AdoptionSpeed was 3 or 4, meaning no adoption recorded within 30 days. A missing later outcome cannot establish how long an animal ultimately waited.

That label answers a limited question about visibility. It gives no evidence about medical urgency or a visitor’s likelihood of donating. I excluded identifiers, photos and free text from inference. The inputs are species, age band, sex, expected adult size and coat length.

Five outer folds held out entire rescuers. Within each training split, three grouped folds supplied predictions to fit nonnegative blend weights summing to one. The candidates were logistic regression, Extra Trees, CatBoost, LightGBM and XGBoost. Extra Trees received essentially zero weight in the final refit.

I replayed a policy featuring one fifth of each held-out fold, reserving a quarter of those slots for random exploration. The table averages 100 draws per fold. The final column asks what share of featured pets had no recorded adoption by day 30.

| Method | ROC AUC | Brier score | Featured share |
|---|---:|---:|---:|
| Constant score with random ordering | 0.490 | 0.250 | 48.63% |
| Age and species | 0.634 | 0.236 | 59.42% |
| CatBoost | 0.665 | 0.229 | 64.65% |
| Blend | 0.665 | 0.229 | 65.57% |

The blend gained 6.15 percentage points over age and species. Its advantage over CatBoost was small. Roughly one in three featured pets still had a recorded adoption within 30 days. Group averages also hide individual errors. The model underestimated the dog rate by about half a percentage point and overestimated the cat rate by about one point.

The online app adapts the replay to a single spotlight. Every fourth hour it rotates among open profiles. All remain selectable. This design limits repeated exposure to the same animals. Its effect on donations or adoptions has yet to be tested.

## Following RM20 through the system

With an illustrative fee of RM1 plus 3%, a supporter’s RM20 leaves RM18.40. A separate sponsor matches up to the gross gift or remaining limit, whichever is smaller. With RM20 available, the ledger credits RM38.40 toward care. Starting example nights contribute nothing to these totals.

The calendar, conflict checks, caps and receipts work. Payment processing, sponsor settlement and disbursement are simulated. No funds move. In a pilot, a verified shelter would receive net gifts through a payment processor. Only settled gifts would qualify for matching. A sponsor would pay the reconciled amount separately to that shelter. Refunds, chargebacks and beneficiary verification would need to be handled before launch.

The server checks role permissions and request rates, rejects occupied nights and uses a revision check to prevent simultaneous updates overwriting one another. Retrying the same gift event cannot release a second match. These safeguards cannot establish a unique human donor.

## Monthly economics for 1,000 active users

I ran a sequential local test of the application handler with 1,000 synthetic guest identities across four weeks. It processed 1,024 requests, returned about 2 MB of JSON and recorded 80 nights. This tests the accounting. The assumed 2% participation rate is a scenario, with no measured conversion data.

| Monthly scenario | Gross gifts | After fees | Separate match | After RM25 hosting reserve |
|---|---:|---:|---:|---:|
| No gifts | RM0 | RM0 | RM0 | −RM25 |
| Five RM10 gifts | RM50 | RM43.50 | RM0 | RM18.50 |
| Twenty RM20 gifts | RM400 | RM368 | RM0 | RM343 |
| Same gifts with four RM25 caps | RM400 | RM368 | RM100 | RM443 |

The browser scores all 672 supported combinations from a 2,017-byte model export. Inference has zero marginal API cost. I estimate US$0 incremental hosting within [Workers](https://developers.cloudflare.com/workers/platform/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) free allowances. The paid Workers plan starts at US$5 per month. RM25 is a planning reserve. Production CPU time, database usage and shared account limits still need monitoring.

The operator supplies existing image tools and time in kind. If ten new portraits cost RM5 each including review, deduct another RM50, bringing the matched example to RM393. This sensitivity case is illustrative. The next pilot should measure preparation time, retries and net funds per visitor against a care-only page.

[Working app](https://pet.aivet.work/) · [Reproducible notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-mobile-ensemble) · [Source and tests](https://github.com/TinyAnts/nightlight-atelier)
