---
title: An AI assistant for logistics work
slug: ai-assistant
tone: navy
art: router
summary: A GPT-4o assistant prototype with retrieval and SQL generation, and the LLM features that reached the product.
where: Optym, logistics software
role: Team lead at HackAIthon 2025; C#/.NET engineer on the assistant prototypes
stack: GPT-4o, Azure OpenAI, RAG, LangChain, ChromaDB, C#, ASP.NET Core, Python, FastAPI
outcome: Led the team that won Optym's HackAIthon in 2025
---

## Prototype and product

Between December 2024 and July 2025 I worked on AI assistant prototypes at Optym's internal hackathons, and led the team that won the 2025 HackAIthon. Separately, I have shipped LLM features in the product itself. This page covers both and keeps them apart.

## What I built in the prototypes

- **The intent router.** GPT-4o decides what a request needs, then hands it to a pluggable C# tool: entity lookup, dispatch optimization or a bulk edit.
- **Calls made as the user.** The user's own token travels with each request to the platform's APIs.
- **Availability filters in plain language**, with chat history kept for the session, built during a 24-hour hackathon.

## What I contributed to as part of the team

- **Retrieval.** A Python and FastAPI service using LangChain, spaCy and ChromaDB, with curated business rules and 452 synonym vectors so the assistant understands the domain's vocabulary.
- **Text to SQL.** Grounded in 22 documented tables and 51 worked examples. When a query fails, the error goes back to the model for another attempt.
- **Records by conversation.** Descriptions and rate-confirmation PDFs become structured data, sent through the existing bulk-upload APIs with errors shown per field.
- **Handling-time prediction.** Random Forest models per location, with a Gradient Boosting fallback, trained on 35,908 past stops.

<figure class="flow" aria-label="Simplified diagram of an assistant's request path">
<ol class="flow__steps">
<li><b>Request</b><span>a question or instruction in plain language</span></li>
<li><b>Assistant API</b><span>.NET, decides what the request needs</span></li>
<li><b>Context</b><span>retrieval over documents, PDF parsing, generated SQL</span></li>
<li><b>Model</b><span>Azure OpenAI writes the answer or the command</span></li>
<li><b>Platform</b><span>entities created through the existing backend</span></li>
</ol>
<figcaption>A simplified diagram of how an assistant like this fits together, drawn for this page. The production design is Optym's.</figcaption>
</figure>

## What went into the product

- **Rate confirmations read by an LLM.** It replaced a set of hand-written PDF parsers, one per broker. I hardened it against empty and malformed model output, and kept it working when the model behind it was retired.
- **An AI voice agent.** I connected a third-party agent to the optimizer through its own microservice, with Azure Service Bus, SignalR updates and settings per organization.

## What I would insist on in any assistant like this

These are my rules for the work, not a description of Optym's code:

- Writes go through the same API and validation as the rest of the product, never straight to the database.
- Generated SQL runs read-only, with a time limit, and is logged.
- Every answer that came from a document can point back to that document.

## What is real on this page

> The hackathon win, my role and the features come from my work at Optym. The diagram is simplified and drawn for this page. No prompts, code or data from Optym appear here.
