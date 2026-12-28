# Kaosnet — The Next‑Gen Modular Product Platform  

**Showcase. Convert. Scale.**  

## Vision  
Kaosnet is a **live showroom** where every product demo‑s itself, then drops into any client site with minimal friction. Built on a **modular plugin architecture**, each SKU (AI chatbot, native scheduling, site generator, deep SEO audit) can be deployed independently or bundled for enterprise consulting.  

## Why Kaosnet Wins  

| Benefit | What It Means for You |
|---------|-----------------------|
| **Zero‑code reuse** | Fresh, clean code – no legacy baggage. |
| **UI‑only kept** | Design system, components, and copy stay identical – brand consistency. |
| **Native scheduling** | Own booking engine, no Cal.com lock‑in. |
| **Plug‑and‑play widgets** | Script‑tag/iframe embeds drop into any site, instantly. |
| **API crown jewel** | Premium, fully‑featured, versioned API – the revenue driver. |
| **White‑label & consulting** | Custom branding, tiered pricing, enterprise services. |

## Product Suite (Each a Separate SKU)  

- **AI Chatbot** – Conversational conversion engine powered by OmniRoute.  
  - *Tools:* `book_appointment`, `capture_lead`, `escalate`, `show_case_study`.  
  - *Deploy:* embeddable widget or headless API.  

- **Native Scheduling / Booking** – Fully in‑house appointment system.  
  - *No third‑party dependencies.*  

- **Site Template Generator** – URL → scrape → ready‑to‑run demo in our design.  
  - *Demo saved to user profile; source code paywalled.*  

- **Deep SEO Audit** – Comprehensive ranking & competitor analysis, free teaser → paywalled PDF report.  

- **Enterprise Consulting** – Custom‑scoped full‑service delivery.  

## Delivery Models  

- **Widget** – Minimal script‑tag/iframe, instant integration.  
- **Headless API** – The premium, most‑built‑out surface (the crown jewel).  
- **Full‑Site / Template** – End‑to‑end demo generated from client URL.  

## Architecture Snapshot  

1. **Data Layer** – PostgreSQL + ORM (Drizzle) – single source of truth.  
2. **Identity & Tenancy** – Better Auth, org‑scoped roles.  
3. **Jobs & Workflow** – Durable queue, no fake sleeps.  
4. **Core Domain** – Framework‑agnostic business logic.  
5. **API** – Versioned, documented, secure.  
6. **Plugin System** – Each product implements a uniform contract.  
7. **Embedding Runtime** – Widget SDK for client sites.  
8. **UI** – Reused as‑is, thin layer calling the API.  

## Build Sequence  

- **Phase 0 – Core Infra** – PostgreSQL, ORM, auth, jobs, plugin contract, design tokens.  
- **Phase 1 – Identity + Tenancy + Flywheel** – data model for leads, users, orgs.  
- **Phase 2 – API + Reference Product** – end‑to‑end demo (e.g., chatbot).  
- **Phase 3 – Remaining Products** – chatbot, scheduling, generator, SEO audit.  
- **Phase 4 – Billing, White‑Label, API Hardening, Docs.**  

## Open Items (Actionable)  

- ✅ Verify OmniRoute tool‑calling & streaming on live instance.  
- ✅ Confirm billing model (subscription vs one‑time).  
- ✅ Lock‑in ORM choice (Drizzle).  
- ✅ Sync local repo → remote (push the `plan` branch).  

## Next Steps  

1. **Push the `plan` branch** to remote so the single source of truth is safely backed.  
2. **Begin Phase 0** – spin up PostgreSQL, set up Drizzle migrations, scaffold auth.  

*All files are in place. The foundation is ready – let’s start building.*