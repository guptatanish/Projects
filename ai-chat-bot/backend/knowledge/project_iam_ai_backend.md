# Enterprise Multi-Agent IAM Assistant Backend (LangGraph)

## Overview & Relationship to IAM AI Assistant UI
The Enterprise Multi-Agent IAM Assistant backend is a production multi-agent AI system built with LangGraph to automate Identity and Access Management (IAM) support and task execution across 4 enterprise applications and 200+ Knowledge Base (KB) documents.
It pairs with the <iam-chatbot> Shadow DOM Web Component and FastAPI BFF documented in `project_iam_ai_assistant.md`: while the UI layer handles embedded widget/web-app rendering, progressive forms, and session isolation, this backend layer handles LangGraph orchestrator routing, RAG retrieval with RBAC/priority filtering, and dynamic tool/prompt execution.

## Key Measurable Impact
- Response Accuracy: >95% good responses across 200+ KB documents and 4 applications (exceeding the 80% target KPI).
- Input Token Usage: ~60% input token reduction in the Action Agent via dynamic prompt and tool loading.
- Code Quality: Passed the 90% SonarQube benchmark across the codebase.

## System Architecture & End-to-End Flow
1. Query Entry & Orchestrator Routing: A user query enters the LangGraph Orchestrator Agent, which applies hybrid keyword plus semantic routing alongside utterance application metadata to select the target agent or natural option.
2. Guidance / Q&A Path (Advisor Agent): Queries needing policy or procedural answers go to the Advisor Agent, which applies Role-Based Access Control (RBAC) and High/Medium document priority filtering, retrieves relevant KB chunks with source citations, and synthesizes grounded answers with hallucination guardrails and clarifying questions on ambiguous intent.
3. Execution Path (Action Agent): Task-execution queries go to the Action Agent, which dynamically loads only role-relevant and application-relevant prompts and tools to cut token usage by ~60% and prevent tool-selection hallucinations.

## Core Contributions by Agent
- Advisor Agent (Built from Scratch): LangGraph RAG workflow across 200+ Knowledge Base documents and 4 applications (>95% accuracy vs. 80% KPI); source citations; RBAC + High/Medium priority filtering; guardrails, hallucination control, and clarifying follow-up questions; configuration-driven onboarding for new Knowledge Base documents and applications without code rewrites.
- Orchestrator Agent (Enhanced): Hybrid keyword + semantic routing; configuration-driven agent registration so new agents do not require rewriting core routing or existing agents; utterance application flag propagation to downstream agents; flexible natural option selection (such as `1`, `1st`, or `agentic` instead of exact labels).
- Action Agent (Enhanced): Dynamic application-aware prompt loading (~60% lower input tokens and fewer long-prompt hallucinations) and role- plus application-scoped tool loading.

## Chunking Benchmarks, Documentation & QA
- Chunking Strategy Benchmarks: Evaluated chunking algorithms and chunk sizes against response quality and token cost to guide future KB iterations.
- Technical Reference Docs: Authored end-to-end Advisor Agent architecture and onboarding documentation.
- QA, Performance & Client Alignment: Conducted targeted performance testing for an enterprise password-management application, partnered with QA to resolve pre-release issues, audited KB content with the client to improve retrieval accuracy, and met the 90% SonarQube benchmark.

## Tech Stack
LangGraph, RBAC, Python.
