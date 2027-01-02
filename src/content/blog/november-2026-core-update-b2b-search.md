---
title: "Google's November 2026 Core Update: What It Did to B2B Search Traffic"
description: "A 21 December analysis of B2B Search Console and GA4 data found clicks down about 3 per cent on average after Google's November 2026 core update, with small sites losing far more. How to check your own Laravel site."
pubDate: 2027-01-02
author: "Stefan Bogdanescu"
tags: ["SEO", "Google", "Core Update", "Analytics"]
featured: false
---

## What the data showed

An analysis by Dan Lauer, published by Search Engine Land on 21 December 2026, looked at Google Search Console and GA4 data from a portfolio of B2B clients. It compared each post-update week with the same week in 2025 to separate the update from Thanksgiving. Across that portfolio, B2B websites lost about 3 per cent of their Google clicks on average.

Google released the November 2026 core update on 10 November at about 1:07pm ET and confirmed completion on 24 November at 9:03am ET, after 14 days. Google described it as a regular update designed to better surface relevant, satisfying content. Across the same portfolio, clicks were already down about 25 per cent year over year before the rollout began, so the update effect sits inside a pre-existing decline. This is a portfolio study. It does not describe your site, and the figures should not be generalised beyond the portfolio studied.

## Why the average hides the story

The headline average of about 3 per cent is not a typical experience. In the portfolio, sites with fewer than 2,000 weekly clicks experienced a median 14 per cent decline after adjusting for seasonality, while sites with more than 10,000 weekly clicks lost 2 per cent. That is a wide spread, and it is the main reason the average can mislead.

A median is not a guarantee for any individual small site, and a 2 per cent loss for larger sites is not evidence of safety. The study shows that the burden was uneven across the portfolio, with smaller sites hit harder on a percentage basis. For a Laravel site, the practical lesson is to compare your own weekly click volume and your own post-update week with the same week in 2025 before treating the portfolio average as a benchmark. Do not assume the portfolio pattern applies to your site, and do not treat any change as a promise of recovery.

## Long queries, small sites, and the pattern behind both

The query-length split is the clearest pattern in the data. Clicks on queries of four or five words fell 6 to 8 per cent, while clicks on one or two word queries remained relatively stable. Non-branded clicks fell 26 per cent week over week, but only 3 per cent after accounting for Thanksgiving.

The study does not prove why longer queries fell more, or why smaller sites were hit harder. It shows an association, not a cause. Longer queries often carry more specific intent, and shorter queries may be more resilient, but that is an interpretation to test against your own Search Console data rather than a conclusion to copy. For a Laravel site, segment clicks by query length and by branded versus non-branded terms before changing templates or content. The pattern to look for is whether your own four and five word queries moved in the same direction as the portfolio, not whether they match the exact percentages.

## The seasonal trap in week-over-week numbers

Week-over-week comparisons are tempting because they are quick, but this update landed close to Thanksgiving. Non-branded clicks fell 26 per cent week over week, yet only 3 per cent after accounting for Thanksgiving. That gap is the seasonal trap: a simple week-over-week view can attribute a holiday effect to the update.

The study used the same week in 2025 as a comparison to reduce that risk. That does not make year-over-year comparisons clean either, because clicks across the portfolio were already down about 25 per cent year over year before the rollout. The safe approach is to hold both baselines in view: compare the post-update week with the same week in 2025, and also check the pre-rollout year-over-year trend. If your Laravel site shows a sharp drop in non-branded clicks, do not label it an update loss until you have separated Thanksgiving and the prior trend.

## What a Laravel site should check now

Start in Google Search Console, not in the codebase. Export clicks for the post-update week and for the same week in 2025. Split the export into one or two word queries and four or five word queries, and record other query lengths separately. Split branded and non-branded clicks as well. Then cross-check the affected landing pages in GA4 for the same dates, so you can see whether the click change matches a session change.

Only after that should you inspect the Laravel side. Check indexation, canonicals, sitemap inclusion and template output for the URLs that lost clicks. Confirm that the pages are still reachable, that canonical tags point where you intend, and that the sitemap and robots rules have not changed. Do not rewrite content solely because a query bucket fell; first confirm the seasonality adjustment and the pre-rollout baseline. This is a diagnostic sequence, not a recovery plan, and it carries no promise of improvement.

## A checklist

- Export GSC clicks for the post-update week and the same week in 2025.
- Split queries into one or two words and four or five words; record other lengths separately.
- Split branded and non-branded clicks; compare week-over-week only with Thanksgiving accounted for.
- Note your weekly click volume against the study's under 2,000 and over 10,000 bands, without assuming your site matches them.
- Cross-check GA4 for the same pages and dates.
- Inspect indexation, canonicals, sitemap inclusion and template output for affected URLs.
- Record the pre-rollout year-over-year baseline before attributing change to the update.
- Set a review date; do not promise recovery from any change.
