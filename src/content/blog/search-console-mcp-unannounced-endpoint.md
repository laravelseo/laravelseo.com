---
title: "Google has a Search Console MCP server, and it is not in the docs yet"
description: "SEOs have found a Search Console MCP endpoint at searchconsole.googleapis.com/mcp that returns clicks, impressions, CTR and position, including AI Overviews data. What MCP is, why it matters next to the API, and how to use an unannounced endpoint sensibly."
pubDate: 2026-12-31
author: "Stefan Bogdanescu"
tags: ["SEO", "Google", "Search Console", "Automation"]
featured: false
---

Search Console has had an API for years, and in December it gained generative AI data in that API. What it did not have, officially, was an MCP server. According to SEOs who went looking, it now has one anyway: a Model Context Protocol endpoint at `searchconsole.googleapis.com/mcp` that Google has not announced.

That is worth understanding even if you never call it, because it tells you where Google's reporting is heading and what the difference between an API and an MCP endpoint actually is.

## What was found

The reports came from SEOs testing the endpoint in the wild. Christian Amling wrote that Google has its own MCP server for Search Console and tells no one, that he tested it, and that it delivers clicks, impressions, CTR and position directly from Google, which previously required a third-party server. He also said the numbers from AI Overviews and AI Mode come from a `GENERATIVE_AI` scope parameter.

Google has not announced MCP support for Search Console. So this is an observed endpoint, not a documented product, and anything built on it today is built on something that can change without notice.

## What MCP is, and why it is not just an API with a new name

An API is built for a developer to write predictable code against: fixed endpoints, fixed parameters, fixed response shapes. MCP, the Model Context Protocol, is built for a model to discover tools and call them on its own. The server describes what it can do; the client decides what to ask for.

The practical difference shows up in what you build. With the Search Console API you write a job that pulls specific metrics for specific properties on a schedule and stores them. With an MCP endpoint you give an agent the ability to ask questions about your search data, and the agent chooses the calls. The first is a pipeline. The second is an assistant with a credential.

That difference matters more for governance than for capability. A pipeline has a fixed blast radius: it reads what the code says it reads. An agent with an MCP connection reads whatever it decides is relevant, and the audit trail is a conversation rather than a query log.

## What the endpoint appears to return

From the reports: clicks, impressions, CTR and position, plus the AI Overviews and AI Mode figures under a separate generative AI scope. In other words, the same core data the API returns, with the December AI additions included.

If that holds, the interesting part is not the data, it is the access pattern. A Laravel application that already pulls Search Console data through the API does not need MCP to get the numbers. It might want MCP if it wants a coding agent or an internal assistant to be able to ask follow-up questions about them without a developer writing each query.

## Why an unannounced endpoint is a specific kind of risk

Undocumented endpoints are not secret, and they are not stable. They exist before their contracts do, which means the error messages are unhelpful, the rate limits are unpublished, and the behaviour can change between Tuesday and Wednesday with no changelog entry to point at.

There is also an authorisation question. An MCP server that exposes Search Console data has to be authorised somehow, and the scope names in the reports suggest OAuth scopes similar to the API's. Whatever credential you grant it, grant the narrowest one that works, and use a property or account that you would be comfortable seeing in an incident report.

The sensible posture for a client-facing agency is: experiment in a test property, do not put it in a production pipeline, and do not promise a client anything that depends on it. If Google announces it, the experiment becomes a plan. Until then it is a signal about direction.

## What to do with this on a Laravel site

If you already have a scheduled command pulling Search Console data through the API, the MCP endpoint changes nothing about it, and you should leave it alone. The API is documented, versioned and supported.

The useful move is to watch the shape of the thing. Google has now shipped generative AI reporting, put it in the API on 9 December, and left an MCP endpoint reachable by the end of the month. That is a clear direction: the reporting surface is being prepared for agents to consume, not only for developers to code against.

The teams that benefit first will be the ones whose data is already in their own database in a shape an agent can read: one row per day per property per query group, with the AI figures kept separate from organic. That is worth building this quarter regardless of what Google announces, because it is the same work either way.

## A checklist

- If you pull Search Console data, keep doing it through the documented API and keep your own history.
- Store AI feature metrics separately from organic totals, so a change in one never hides in the other.
- If you test the MCP endpoint, do it in a test property with a narrow scope.
- Do not put an unannounced endpoint in a client deliverable or a contract.
- Watch the Search Console changelog for an announcement before you plan around it.
- Make your data agent-readable now: one row per day, property and query group, in your own database.
