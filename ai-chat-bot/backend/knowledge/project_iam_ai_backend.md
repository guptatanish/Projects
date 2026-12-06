# Enterprise Multi-Agent IAM Assistant Backend (LangGraph & AWS Bedrock)

## Overview & Relationship to IAM AI Assistant UI
The Enterprise Multi-Agent IAM Assistant backend is a production multi-agent AI system built with LangGraph and AWS Bedrock to automate Identity and Access Management (IAM) support and task execution across 4 enterprise applications and 200+ Knowledge Base (KB) documents.
It pairs with the <iam-chatbot> Shadow DOM Web Component and FastAPI BFF documented in `project_iam_ai_assistant.md`: while the UI layer handles embedded widget/web-app rendering, progressive forms, and session isolation, this backend layer handles orchestrator routing, RAG retrieval over S3/Confluence, RBAC/priority filtering, caching, and dynamic tool/prompt execution.

## Key Measurable Impact
- Response Accuracy: >95% good responses across 200+ KB documents and 4 applications (exceeding the 80% target KPI).
- Response Latency: ~30% latency reduction via Redis caching.
- Input Token Usage: ~60% input token reduction in the Action Agent via dynamic prompt and tool loading.
- Code Quality: Passed the 90% SonarQube benchmark across the codebase.

## System Architecture & End-to-End Flow
1. Query Entry & Orchestrator Routing: A user query enters the LangGraph Orchestrator Agent, which applies hybrid keyword plus semantic routing alongside utterance application metadata to select the target agent or natural option.
2. Guidance / Q&A Path (Advisor Agent): Queries needing policy or procedural answers go to the Advisor Agent, which checks Redis cache, applies Role-Based Access Control (RBAC) and High/Medium document priority filtering, retrieves relevant KB chunks from Amazon S3 and Confluence with source citations, and synthesizes answers via AWS Bedrock with hallucination guardrails and clarifying questions on ambiguous intent.
3. Execution Path (Action Agent): Task-execution queries go to the Action Agent, which dynamically loads only role-relevant and application-relevant prompts and tools to cut token usage by ~60% and prevent tool-selection hallucinations.
4. Event-Driven KB Ingestion: Adding or modifying KB documents in Amazon S3 triggers an AWS Lambda function that automatically generates sidecar metadata files and ingests updated content into the knowledge base.

## Core Contributions by Agent
- Advisor Agent (Built from Scratch): LangGraph + AWS Bedrock RAG across 200+ KB docs and 4 applications (>95% accuracy vs. 80% KPI); S3 + Confluence ingestion with source citations; AWS Lambda sidecar metadata automation on S3 add/modify events; RBAC + High/Medium priority filtering; guardrails, hallucination control, and clarifying follow-up questions; Redis caching (~30% faster responses); configuration-driven onboarding for new KB docs and applications without code rewrites.
- Orchestrator Agent (Enhanced): Hybrid keyword + semantic routing; configuration-driven agent registration so new agents do not require rewriting core routing or existing agents; utterance application flag propagation to downstream agents; flexible natural option selection (such as `1`, `1st`, or `agentic` instead of exact labels).
- Action Agent (Enhanced): Dynamic application-aware prompt loading (~60% lower input tokens and fewer long-prompt hallucinations) and role- plus application-scoped tool loading.

## Chunking Benchmarks, Documentation & QA
- Chunking Strategy Benchmarks: Evaluated chunking algorithms and chunk sizes against response quality and token cost to guide future KB iterations.
- Technical Reference Docs: Authored end-to-end Advisor Agent architecture and onboarding documentation.
- QA, Performance & Client Alignment: Conducted targeted performance testing for an enterprise password-management application, partnered with QA to resolve pre-release issues, audited KB content with the client to improve retrieval accuracy, and met the 90% SonarQube benchmark.

## Tech Stack
LangGraph, AWS Bedrock, Amazon S3, AWS Lambda, Redis, Confluence, RBAC, Python.
