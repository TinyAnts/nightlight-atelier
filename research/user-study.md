# Nightlight supporter study
**Protocol v1.** Register before recruitment. No responses had been collected when this protocol was drafted.

## Aim

Does the offer of a digital rescue portrait change hypothetical gift choice for the same animal and care calendar? Can volunteers independently complete key demo tasks and understand the example fee and simulated checkout?

## Design

The online study lives at `/study/index.html`. Participants are adults who opt in. The server independently assigns each anonymous browser key, with equal probability, to one of two versions of the same fictional Kiko vignette: care-only, or care plus a digital portrait for completing the four-night week. Both use the same price (RM5 per open night). The scenario runs before access to the demo tasks. The study has three steps.

1. View the assigned offer, choose a hypothetical gift of RM0/5/10/20, and rate confidence from 1 to 5.
2. Try three tasks in the working Nightlight demo. Record whether each was completed alone, needed help, or was skipped. The outcome is self-reported, not instrumented task completion.
3. Answer two comprehension questions, a keepsake format preference, optional companion-animal ownership and optional location category. The browser sends the fixed-choice responses only on submission. No payments, free text, contact details, account details or actual rescue data are collected by the study.

No pre-filled feedback or seed responses. Server assigns condition and enforces a single completed response per randomly generated browser key. A temporary hashed daily network bucket limits abuse. This cannot prove one response per human. Browser storage must stay available for the response to remain withdrawable. Participants may withdraw any time before their data are removed by the retention cleanup (completed entries 180 days; incomplete entries 30 days; cleanup runs on subsequent study activity). Standard hosting logs may process request metadata.

## Recruitment

Recruit up to 60 genuine consenting adults from Raj's friends and community (and followers if Raj elects to post the link). Enroll over seven consecutive days, or until the recruitment cap is reached, whichever comes first. This small voluntary convenience sample is meant to provide exploratory evidence. Do not recruit directly from actual Malaysian shelters or rescuers, consistent with the organizer's [FAQ](https://www.kaggle.com/competitions/petfinder-ai-fur-good/discussion/772118). Do not promise rewards, suggest a preferred choice or ask anybody to donate. Do not publish individual results. If a smaller number responds, report the actual count and uncertainty. Avoid looking at arm outcomes mid-recruitment to decide when to stop.

Suggested invitation (send only if Raj approves):

> I'm testing a small project for a pet rescue fundraising challenge. Would you try a five-minute demo and tell me honestly what feels useful or confusing? Everything is fictional, there are no real payments, and the questionnaire is anonymous. Adults only. Please respond once. It helps just as much if you'd choose to give nothing.
>
> https://pet.aivet.work/study/index.html

## Analysis

Primary endpoint: mean amount personally considered (RM including zero) among submitted responses in each assigned version. Report complete-case contrast (portrait minus care), enrolled and completed counts and completion rates by arm. Secondary descriptive endpoints are share considering any gift, confidence rating, task completion alone/help/skipped, fee and simulation comprehension, and keepsake preference. Do not call hypothetical gift amounts revenue or measured real donations. A lower completion rate in one arm could mean selection bias. With zero responses, report no evidence. With under five per group, report counts only.

The read-only results dashboard is at `/study/index.html#results`. Its group-level summaries are calculated from D1 responses, and suppressed for groups with under five completions. No raw-data endpoint exists. Results do not contain individual IDs or cross-tabs. If an arm is empty, the contrast is unavailable. The comparison is exploratory and the sample is self-selected; don't claim statistical significance, actual donation uplift or applicability to the Malaysian population from this study. Task outcomes are self-reported and participants can skip.

Before sharing results in Kaggle, capture the date and group denominators, distinguish hypothetical donation intent from actual donations, and report any usability issue that arose. Do not revise the study version after the first real enrollment; if the design changes, assign a new version and analyze separately.
