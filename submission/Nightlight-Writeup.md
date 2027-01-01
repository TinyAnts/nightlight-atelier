# Nightlight Atelier | Until they find home, let them find you

![Nightlight Atelier. Sponsor a night of care and keep a portrait.](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/Nightlight-Cover.png)

Kiko has three nights covered. The most beautiful thing you can give him isn’t a painting. It’s Thursday.

Growing up in India, I saw how many dogs live on the streets or wait in shelters. Now, as I finish my veterinary degree after working in AI engineering, I keep coming back to one question: what if caring for an animal didn’t require taking it home?

That’s why I built [Nightlight Atelier](https://pet.aivet.work/). In the demo, RM5 covers Thursday on Kiko’s calendar. RM20 takes him through Sunday. If you finish his week, you get a digital painting of him to keep. Months later, Kiko could still be on your wall.

![Kiko’s calendar on desktop and mobile with four nights selected](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/Screen-2.png)

## Try the working demo

1. Open [Kiko’s calendar](https://pet.aivet.work/#care/kiko). Drag the divider to compare his photograph with his portrait. In a fresh week, select Thursday through Sunday, simulate the gift and download *Candlelight*. If those nights are taken, start a new week in the rescue lab.
2. Open the [sponsor dashboard](https://pet.aivet.work/#sponsor). Check the total, reduce the remaining budget and try a second gift. Only the unused match can be released.
3. In [Add a pet](https://pet.aivet.work/#profile), use a male, medium-sized, short-haired dog. Change only the age from 2 to 36 months. The estimated chance of no recorded adoption by day 30 rises from 38.3% to 68.1%. The same dog moves from eighth to third in the initial ranking. Add the profile, post a care note or mark it adopted.

![The rescue lab shows a photo and a painting for each animal](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/Screen-1.png)

Guests can try all three roles in their own week. Rescuers can share a supporter link and revoke a sponsor’s access key. Supporters can revisit receipts. A demo login doesn’t verify a rescue’s identity.

Operator-written care updates, downloadable keepsakes, manual monthly pledges and consented rollover connect supporters to the same animal over time. An anonymous ledger shows every gift, fee and match. Common screens support English and Bahasa Melayu.

## What does a night cover?

RM5 is a share of a pooled care fund. Boarding may cost more. Cover four nights or finish the week to unlock a portrait. All seven in one gift unlock the full set. Adoption closes the calendar. Earlier gifts stay in the fund.

![The supporter’s receipt and downloadable digital portrait](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/Screen-3.png)

Before publishing a photo and portrait together through the repository, the operator checks details like the markings around the eyes. Rescue staff select the pair in the form. There’s no image generation bill at checkout.

The pets are fictional. I checked each AI-generated pair by eye. You can preview frames or try your own artwork locally. Print costs and owner recognition remain untested; the survey tests stated intent, not purchases.

## Who gets seen first?

During my clinical training as a veterinary student in Wrocław, I’ve learned to ask what’s missing from a history. Is Kiko eating? Has his breathing changed since yesterday? His age, size and coat length tell me none of that. So I kept medical urgency out of the ranking.

As a former AI engineer at the Veterinary Information Network, I wanted an outcome I could actually check: could I give more visibility to pets who might still be waiting a month later?

India is where the idea started for me. To test it, I used PetFinder.my’s Malaysian adoption records. Of 14,993 listings, I kept 11,565 single-pet records from 4,305 rescuers that fit the app’s inputs. In 5,632 cases, there was no recorded adoption within 30 days (AdoptionSpeed 3 or 4). Those labels can’t tell me how long each pet ultimately waited or whether anyone would donate.

The model uses species, age band, sex, expected adult size and coat length. I left out identifiers, photos and free text.

I compared five complementary methods: CatBoost learns categorical interactions, LightGBM uses efficient leaf-wise boosting, XGBoost adds regularized boosting, Extra Trees tests randomized tree ensembles, and logistic regression supplies a simpler probability model. Five outer folds hold out entire rescuers; three inner grouped folds fit nonnegative blend weights. Extra Trees received almost no weight. This avoids treating a familiar rescuer as an unseen one.

![Validation and spotlight rankings for two ages of the same dog](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/03-Spotlight-Model.png)

To test who would get seen, I featured one in five pets from each held-out group. I kept a quarter of those spots open to pets chosen at random. Across 100 draws per fold, the final column measures featured pets with no recorded adoption by day 30.

| Method | ROC AUC | Brier score | Featured share |
|---|---:|---:|---:|
| Constant score with random ordering | 0.490 | 0.250 | 48.63% |
| Age and species | 0.634 | 0.236 | 59.42% |
| CatBoost | 0.665 | 0.229 | 64.65% |
| Blend | 0.665 | 0.229 | 65.57% |

With the blend, 65.57% of featured pets had no recorded adoption by day 30, up 6.15 percentage points from the age-and-species baseline. CatBoost alone came close. Across all test profiles, the model underestimated that 30-day rate for dogs by about half a percentage point and overestimated it for cats by about one point.

I didn’t want a lower score to bury a pet. Every fourth hour, the app rotates the spotlight among open profiles. You can always browse every pet. I haven’t measured donation or adoption uplift. I tested [text](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-text-challenger-benchmark), [richer structured fields](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-structured-challenger) and [DINOv2](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-dinov2-multimodal-challenger?scriptVersionId=391425551), a self-supervised vision transformer. AUC reached 0.6685, 0.6934 and 0.6943 respectively. Structured inputs yield better Brier (0.2209) and featured share (70.25%) than the vision/text blend (0.2215; 69.67%). [Full comparison](https://pet.aivet.work/research/). Both remain research-only; new inputs require fairness and serving review.

## Where does the RM20 go?

With an example fee of RM1 plus 3%, RM18.40 of your RM20 goes toward care. A sponsor matches your gift up to their remaining budget. If they have RM20 left, that brings the total to RM38.40. The three prefilled nights don’t count toward it.

![RM20 becomes RM18.40 after fees, then RM38.40 with a full match](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/02-Gift-Flow.png)

No money moves in the demo. In a pilot, a processor would send net gifts to a verified shelter; a sponsor matches settled gifts separately. Beneficiary checks, refunds and chargebacks still need implementation.

![The sponsor dashboard shows matched gifts and remaining budget](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/Screen-4.png)

If two people pick Thursday at once, the server checks the calendar version and rejects double bookings. Retrying a gift can’t release a second match. Permissions and rate limits help, though they can’t identify unique donors. The source includes automated tests for simultaneous gifts, capped matching and rollover consent. The 30 tests also cover photo reuse, ledger reconciliation and anonymous pilot feedback; neither photo checks nor ledger arithmetic verify identity or payout.

## What would it cost to run for 1,000 people a month?

My local sequential simulation of 1,000 guests generated 1,024 requests, about 2 MB of JSON and 80 covered nights. This checks accounting rather than load capacity. The 2% gift rate is assumed.

| Monthly scenario | Gross gifts | After fees | Separate match | After RM25 hosting reserve |
|---|---:|---:|---:|---:|
| No gifts | RM0 | RM0 | RM0 | −RM25 |
| Five RM10 gifts | RM50 | RM43.50 | RM0 | RM18.50 |
| Twenty RM20 gifts | RM400 | RM368 | RM0 | RM343 |
| Same gifts with four RM25 caps | RM400 | RM368 | RM100 | RM443 |

I compiled the fitted ensemble into a 2,017-byte table covering all 672 supported inputs. The phone looks up a probability instantly; no model server, API key or user data upload is needed for prediction. I estimate US$0 extra hosting within the [Workers](https://developers.cloudflare.com/workers/platform/pricing/) and [D1](https://developers.cloudflare.com/d1/platform/pricing/) free allowances. I’d monitor CPU time, database use and shared limits. I budgeted RM25 as a reserve. Paid Workers plans start at US$5 monthly.

The table assumes the operator contributes their time and image tools. If ten portraits cost RM5 each including review, the matched example drops from RM443 to RM393.

## Would the portrait make a difference?

In my [five-minute supporter study](https://pet.aivet.work/study/index.html), volunteers see the same fictional dog and price, randomly assigned with or without a portrait offer. On 1 January, 25 friends had completed it (12 care-only, 13 portrait). Mean hypothetical gifts were RM15.83 and RM16.92; confidence ratings were 3.17/5 and 4.77/5, respectively. All considered giving. Twenty-two preferred a print or frame. Only 15 completed the calendar alone and 18 understood fees, so I’d simplify those steps. [Interim results](https://pet.aivet.work/study/index.html#results) are exploratory: a small voluntary convenience sample, self-reported tasks, no verified payments or generalizable fundraising effect. A separate [shelter task pilot](https://pet.aivet.work/pilot/index.html) is open; independent responses and measured preparation costs are pending.

## How the app fits together

![The three roles share a calendar through a Cloudflare Worker and D1](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/01-App-Structure.png)

[Portrait workflow](https://raw.githubusercontent.com/TinyAnts/nightlight-atelier/8f53562a47922a30c38e11a959b6656d43ea422f/submission/art/04-Portrait-Workflow.png) · [All four flowcharts (PDF)](https://github.com/TinyAnts/nightlight-atelier/blob/main/submission/art/Nightlight-Flowcharts.pdf)

[Working app](https://pet.aivet.work/) · [Reproducible notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-mobile-ensemble) · [Source and tests](https://github.com/TinyAnts/nightlight-atelier)

[Updated walkthrough (2:53)](https://youtu.be/OV2GBYwnBGI)
