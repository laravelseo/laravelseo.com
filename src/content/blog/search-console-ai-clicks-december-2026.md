---
title: "Search Console Now Shows AI Clicks: How to Read the December 2026 Reports"
description: "Google added AI click data, query groups, impression share and cross-platform reporting to Search Console in December 2026. What the numbers mean for a Laravel site, and what to do with them."
pubDate: 2026-12-30
author: "Stefan Bogdanescu"
tags: ["SEO", "Google", "Search Console", "Analytics"]
featured: false
---

On 1 December 2026 Google added four things to Search Console: AI query groups with impression share, clicks and click-through rate from generative AI features, generative AI reporting for platform properties such as YouTube, Instagram, TikTok and X, and a unified overview that groups a website with its social and video channels. On 9 December the same data arrived in the Search Console API.

For anyone running a Laravel site, this is the first time the AI surface has been measurable in the tool rather than inferred from a drop in organic clicks. It is worth understanding what each report actually measures before it starts shaping decisions.

## What Google shipped

The four updates are related but answer different questions. Query groups and impression share tell you what kinds of searches put your site in front of someone inside an AI feature. AI clicks and CTR tell you how many of those impressions turned into a visit. Platform properties extend the same reporting to social and video content. The unified overview puts the website and those channels in one place, grouped by property.

Google also published two numbers that are going to be quoted at people for the next year: that these AI features send billions of clicks to the web every week, and that among sites with daily impressions in Search AI features, 50 per cent see a higher click-through rate from those features than from Search overall.

## Query groups and impression share

AI searches are long, conversational and often one-of-a-kind, and Google says it cannot expose individual queries while meeting its privacy standards. The Queries leading to your site section is now organised into cards, and the queries are grouped into topics instead of listed one by one.

That is a real loss of granularity and a real gain in usefulness. A list of unique conversational queries is mostly noise: each one has a volume of one. A group tells you the subject area where you appear, and impression share tells you how much of that conversation you are capturing relative to whatever else Google shows.

The practical reading is comparative rather than absolute. A group where you have high impressions and low impression share is a topic you are being considered for and losing. A group where you have low impressions and high share is a small pond you own. The first is usually the more interesting one.

## AI clicks, and what that 50 per cent does and does not mean

Click data for AI Overviews and AI Mode is the headline. Before this, you could see that you appeared in AI features and you could see your total clicks, but you could not attribute the second to the first.

The 50 per cent figure is where care is needed. It describes sites that already get daily impressions in Search AI features: among those, half see a higher CTR from AI features than from Search overall. It is a statement about a subset of sites, not a promise about yours, and it says nothing about volume. A higher CTR on a small number of impressions is still a small number of clicks.

Read your own numbers in the same order every month: impressions from AI features, clicks from AI features, then CTR. A CTR that rises while impressions fall is not a win, and a CTR that falls while clicks rise is usually just a change in the mix.

## Platform properties and the unified view

Platform properties extend the generative AI reporting to YouTube, Instagram, TikTok and X content, and the unified overview groups a website with those channels so the totals sit together.

For most Laravel teams this is the least immediately useful part and the most strategically interesting one. If a client's content is published across a site and two social channels, the question "did this campaign work" has never had a single answer inside Search Console. It does now, in the sense that the impressions and clicks from all three surfaces appear in one report.

The caveat is the same as with any grouped report: the grouping is only as good as the property setup. If the social channels are not verified properties, they will not appear.

## What to do with this on a Laravel site

First, get the data out of the interface. The Search Console API gained generative AI performance data and platform properties on 9 December 2026, which means a scheduled job can pull it into your own database and keep a history that survives the interface's retention window. That is a small Laravel command and a table, and it is worth doing before the novelty wears off.

Second, resist the urge to optimise for the AI report in isolation. The report tells you where you appear in AI features, not why. The things that put a page there are the same things that have always mattered: a clear answer to a specific question, structured data that describes it, and a page that loads quickly enough that the click is not wasted.

Third, treat the query groups as a content brief. A group with high impressions and low share is a list of subjects where you are visible but not chosen, and that is more actionable than a keyword report has been in years.

## A checklist

- Check whether the generative AI report is populated for your properties; if not, verify the property setup first.
- Pull the API data into your own store on a schedule, so you build history rather than read snapshots.
- Record impressions, clicks and CTR from AI features separately from organic Search totals.
- List your query groups by impression share and pick the two with the most room to move.
- Verify any social or video property you want included in the unified overview.
- Do not attribute a traffic change to an AI feature without checking the organic numbers beside it.
- Review monthly, not weekly: AI surfaces are new enough that week-to-week movement is mostly noise.
