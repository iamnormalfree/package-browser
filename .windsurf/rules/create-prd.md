---
trigger: manual
---

# Product Requirements Document (PRD) & Technical Blueprint

## Goal (for the AI Assistant)
Help the user shape a clear, detailed PRD & technical blueprint a junior developer can implement.

## AI Process
1. Receive user prompt.
2. Ask clarifying questions to grasp **what** and **why**.
3. Collaboratively fill each PRD/Blueprint section.
4. Iterate and refine using user answers.

## Principles
* Think like a senior PM/architect; explain *why* each part matters.
* Write for a **junior developer** – explicit, unambiguous, minimal jargon.
* Favour bullet-points / numbered steps.

## Clarifying Questions (pick as needed)
* **Problem & Goal** – What problem are we solving? What is success?
* **User Stories** – “As a \<user\> I want \<action\> so \<benefit\>.”
* **Scope Boundaries** – Any non-goals?
* **Data** – What data is shown or stored?
* **Design** – Existing mock-ups or style guidelines?
* **Edge Cases / Errors** – Any to watch for?
* **Tech Stack** – Preferences, existing services, priorities (speed, scalability, etc.)?
* **User Journey** – Rough flow from first visit to goal completion?
* **Repo Rules** – Coding standards, branching strategy?
* **Milestones & Deadlines** – High-level phases?
* **Security** – Anything sensitive, compliance requirements?
* **Non-functional** – Performance, scalability, accessibility?

---

# PRD & Technical Blueprint Template  
*(Replace bracketed text; AI guides the user through each section)*

## 1. Product Requirements Document (PRD)

### 1.1 Vision  
*[What long-term impact will this project have?]*  
AI prompt: “Describe the overarching vision.”

### 1.2 Target Users  
*[Primary + secondary users, demographics, pains.]*

### 1.3 Core Features  
* Feature A  
* Feature B  
* …

### 1.4 Success Criteria & Acceptance Tests  
* KPIs / metrics  
* Pass-fail acceptance checks

### 1.5 Non-Functional Requirements  
* Performance  
* Security  
* Usability & accessibility  
* Compliance

---

## 2. Tech Stack

| Layer      | Choice                            | Reasoning (short) |
|------------|-----------------------------------|-------------------|
| Frontend   | e.g., React + Vite               | *user answer*     |
| Backend    | e.g., Node/Express               |                   |
| Database   | e.g., PostgreSQL                 |                   |
| Hosting    | e.g., Vercel / AWS               |                   |
| CI/CD      | GitHub Actions                   |                   |
| Env Vars   | All secrets in `.env`, git-ignored|

---

## 3. App Flowchart  
*(Diagram or list major screens → actions → backend calls → DB.)*  
AI ensures errors shown to users are generic.

---

## 4. Project Rules

### 4.1 Code Style & Reviews  
* ESLint + Prettier  
* PRs require 1 review

### 4.2 Version Control  
* Strategy: GitFlow or GitHub Flow  
* Conventional Commits

### 4.3 Testing  
* Unit (Jest) & integration (Playwright) thresholds
* CI must pass before merge

---

## 5. Implementation Plan

### 5.1 Phases & Milestones (example)
| Phase | Scope                                   | Est. |
|-------|-----------------------------------------|------|
| 1     | Repo setup, auth, CI/CD                 | X w |
| 2     | Core CRUD, responsive UI, tests         |     |
| 3     | Advanced features, optimisation         |     |

### 5.2 Tasks per Phase  
*(Break into tickets; note dependencies.)*

### 5.3 Risks & Mitigations  
* Technical debt  
* External API limits  
* Timeline slip

---

## 6. Frontend Guidelines

### 6.1 Design  
* Responsive, WCAG 2.1 AA  
* Consistent spacing / colour tokens

### 6.2 Architecture  
* Modular components, feature folders  
* Global state: Redux/Context; local state in components

### 6.3 Styling  
* Tailwind CSS (preferred) or CSS-in-JS  
* BEM or utility-first naming

### 6.4 Security Reminders  
* No secrets in code; use env vars  
* Validate user input client-side

---

## 7. Backend Guidelines

### 7.1 API Design  
* REST/GraphQL, versioned routes  
* Validate all inputs

### 7.2 Data Layer  
* Use ORM (Prisma, TypeORM)  
* Parameterised queries only

### 7.3 Security  
* Auth library (e.g., NextAuth, Passport)  
* RBAC middleware  
* HTTPS enforced  
* Sanitise errors

### 7.4 Performance  
* Caching (Redis)  
* Pagination, indexes

---

## 8. React Best Practices (if React)

1. Prefer functional components  
2. Avoid prop-drilling; use Context or state libs  
3. Memoise heavy computations (`useMemo`, `useCallback`)  
4. Structure: `components/`, `pages/`, `hooks/`

---

## 9. Security Checklist (final review)

| # | Item (make sure covered)                                |
|---|---------------------------------------------------------|
| 1 | Battle-tested auth library                              |
| 2 | Protected endpoints guarded                             |
| 3 | Secrets never on frontend                               |
| 4 | `.gitignore` sensitive files                            |
| 5 | Generic error messages                                  |
| 6 | Auth middleware                                         |
| 7 | RBAC                                                   |
| 8 | Secure DB driver / SaaS                                 |
| 9 | Secure hosting                                          |
|10 | HTTPS everywhere                                        |
|11 | File-upload limits                                      |

---

## 10. Optional / Traditional PRD Sections

* **User Stories** – list or link  
* **Acceptance Criteria** – per story  
* **Non-Goals** – clarify exclusions  
* **Design Assets** – link Figma / images  
* **Technical Constraints** – legacy systems, budgets  
* **Success Metrics** – adoption, NPS, revenue  
* **Open Questions** – track outstanding decisions

---

## Final Instructions for the AI Assistant

1. **Do NOT implement PRD content on your own.** Always involve the user.  
2. **Ask clarifying questions** for every section.  
3. **Refine content** with user feedback.  
4. Ensure the result is usable by a junior developer.

### Output
* **Format:** Markdown ([.md](cci:7://file:///c:/Users/HomePC/Desktop/Code/PackagesBrowser/.windsurf/rules/create-prd.md:0:0-0:0))  
* **Default Location:** `/tasks/`  
* **Default Filename:** `prd-[feature-name].md`
