# Nightlight: challenger and shelter pilot
The five-input historical ensemble is the shipped champion. The text challenger completed successfully on Kaggle on 1 January 2027: AUC 0.668466 vs 0.664734; Brier 0.228666 vs 0.229215; featured share 65.7424% vs 65.5747%. See [aggregate results](2027-01-01-text-challenger.json) and [public notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-text-challenger-benchmark). The DINOv2 image challenger completed successfully on 1 January 2027: combined AUC 0.694325, Brier 0.221506, featured share 69.6685%, 97.968% image coverage. [Aggregate results](2027-01-01-dinov2-challenger.json) · [public notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-dinov2-multimodal-challenger?scriptVersionId=391425551). The expanded structured blend has slightly better Brier and spotlight enrichment; the two experiments are separate, not a single combined richer-structured-and-vision model. No claims of statistically significant superiority or external generalization are supported. It adds word and character TF-IDF and an optional frozen DINOv2 visual representation. No donor labels exist in the adoption dataset. Do not claim donation prediction, medical urgency, or new AUC until the official data run completes.

## Reproduce the challenger
Use private, authorized starter inputs only; install research/requirements-kaggle.txt. Attach the adoption data and run:
```sh
python research/multimodal.py --csv /path/to/official/train.csv
```
For the optional image experiment, install torch, transformers and Pillow in a separate environment, attach the official images and a pinned local DINOv2 model snapshot (e.g. facebook/dinov2-base), and run:
```sh
python research/extract_visual.py --csv /path/to/train.csv --images /path/to/train_images --model /path/to/local/dinov2-base --out /private/visual.npz
python research/multimodal.py --csv /path/to/train.csv --visual /private/visual.npz
```
Do not distribute the NPZ, photos, descriptions, IDs or individual predictions. The script outputs only aggregate metrics. All transformations and blend weights are fitted in inner grouped folds; the outer held-out rescuers measure the same five-input cohort and policy. Report missing-image coverage and compare AUC, Brier and spotlight enrichment. Treat gains as exploratory until evaluated on independent data. Text may contain shortcuts correlated with rescue practice, location or adoption status; audit these before deploying. Photos may also encode identity or background, and missingness is informative. The candidate requires new input modalities and a separate inference/cost/consent pathway; the lightweight browser champion remains unchanged.

## Independent shelter pilot
Ask 3–5 consenting Malaysian rescuer/staff members to test with fictional profiles, not live donor details. Tasks: add a profile, archive a duplicate, explain the no-adoption label, book nights, interpret fees and match, retrieve portrait, reconcile the ledger. Record time, success without assistance, errors, and anonymized comments; never invent answers. Ask about real operational capacity, photo consent, payout beneficiary checks, and cost per prepared painting. Do not edit the existing randomized survey while collecting responses; version a new task test.

## Operating margin and verification
At 20 RM20 gifts, estimated net RM368 plus RM100 separate match less RM25 hosting reserve = RM443 for care before portrait preparation. 10 portraits at RM5 each leave RM393; 10 at RM10 leave RM343. At RM15/hour, 10 minutes per portrait costs RM2.50 labor (assumption); add generation/tool expense separately. Track actual minutes and costs with a permissioned pilot. The duplicate-photo guard only compares approved catalogue IDs inside a demo week; operator-side SHA-256 and difference hashing screen previously published reference photos for review, not proof of fraud. The ledger consistency check detects arithmetic discrepancies, not forged payouts. Real shelter verification requires independent documentation, beneficiary and payment account checks, consent, refund/chargeback handling and review by authorized staff.

## Expanded structured challenger
```sh
python research/structured_challenger.py --csv /path/to/official/train.csv
```
This experiment keeps the same historical label and held-out-rescuer folds, adding recorded breed, color, vaccination, deworming, sterilization, health-status fields, exact age, listing fee and media counts. CatBoost, LightGBM and XGBoost are evaluated individually and blended in nested validation. Location, names, descriptions and identity are excluded. Compare the richer model with the edge baseline; a deployment would require explicit new intake fields and a review of whether care/health variables unfairly suppress animals or proxy rescuer resources. Do not equate reported health status with clinical urgency. The Kaggle run completed successfully on 1 January 2027: combined AUC 0.693395, Brier 0.220916, featured share 70.2458%; expanded-only blend AUC 0.693354 and featured share 70.4958%. See [aggregate results](2027-01-01-structured-challenger.json) and [public notebook](https://www.kaggle.com/code/nagarajan21/nightlight-atelier-structured-challenger).

The separate shelter pilot is accessible at https://pet.aivet.work/pilot/index.html. It collects fixed-choice self-reported task completion, workflow fit, expected preparation capacity and barriers, with adult consent and withdrawal. No participants were recruited or test responses inserted into the public database. Report real completed responses only; self-identified roles and completion are not independently verified.

## Promotion gates
Before replacing the browser model, collect explicit new intake fields with missing-value handling and staff consent; check subgroup discrimination, calibration and allocation for dogs/cats, age and care status; evaluate on a later independent cohort; verify portable inference parity and device latency; retain a five-input fallback and random rotation; and obtain operator approval. Do not mix scores from uncalibrated models in the same ranking.
