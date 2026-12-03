---
title: An AI assistant for logistics work
slug: ai-assistant
summary: Azure OpenAI with retrieval, PDF parsing and SQL generation, wired into a logistics platform's own entities.
where: Optym, logistics software
role: Architect and backend engineer; team lead at HackAIthon 2025
stack: Azure OpenAI, retrieval-augmented generation, C#, .NET, SQL Server
outcome: Led the team that won Optym's HackAIthon in 2025
---

## Two pieces of work

At Optym's HackAIthon in 2025 I led the team that won, with an AI assistant for logistics workflows: natural language in, PDF reading, and backend orchestration behind it.

Separately, as part of my job, I architected and built a multi-modal AI assistant for the platform.

## What the assistant does

- **Creates and manages records by conversation.** Users set up carriers, drivers, time-off requests and other operational data by describing them, instead of filling in forms.
- **Reads PDFs.** Documents that arrive as PDFs become structured data the platform can use.
- **Answers questions from the database** by generating SQL against the operational data.
- **Retrieves context** with retrieval-augmented generation, so answers rest on the platform's own documents.
- **Predictive analytics and voice input**, alongside text.

<figure class="flow" aria-label="Simplified diagram of an assistant's request path">
<ol class="flow__steps">
<li><b>Request</b><span>text or voice from a user</span></li>
<li><b>Assistant API</b><span>.NET, decides what the request needs</span></li>
<li><b>Context</b><span>retrieval over documents, PDF parsing, generated SQL</span></li>
<li><b>Model</b><span>Azure OpenAI writes the answer or the command</span></li>
<li><b>Platform</b><span>entities created through the existing backend</span></li>
</ol>
<figcaption>A simplified diagram of how an assistant like this fits together, drawn for this page. The production design is Optym's.</figcaption>
</figure>

## What I would insist on in any assistant like this

These are my rules for the work, not a description of Optym's code:

- Writes go through the same API and validation as the rest of the product, never straight to the database.
- Generated SQL runs read-only, with a time limit, and is logged.
- Every answer that came from a document can point back to that document.

## What is real on this page

> The hackathon win, my role and the assistant's capabilities come from my work at Optym. The diagram is simplified and drawn for this page. No prompts, code or data from Optym appear here.
