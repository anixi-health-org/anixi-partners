# Anixi for Partners: Insurance and Corporate

Medical schemes, insurers and employers sponsor chronic care for the Warriors they cover.
This repo is their web portal. Everything clinical stays in Django; this portal only ever sees
what a Warrior agreed to share, and employers never see anything about an individual's health.

## 1. Who they are and what they get

| | Insurance partner | Corporate partner |
|---|---|---|
| Examples | Medical schemes, administrators, health insurers | Employers, unions, wellness programme owners |
| Pays for | Chronic care programmes for members (diabetes, hypertension, HIV, asthma, mental health) | Wellness and chronic care benefits for employees |
| Brings Warriors by | Member list (scheme + member number), join code | Employee list (email / phone / employee number), join code |
| Sees | Aggregate outcomes; identified members **only** with the Warrior's explicit care-management consent | Aggregate participation and outcomes only, never per person |
| Acts | Care managers follow up consented high-risk members; designate network practices | Wellness campaigns and nudges (approved templates) |

### Hard rules (enforced in Django, not the portal)

1. **Consent first.** A Warrior is in a programme only after they accept it in the app. Two levels:
   - `aggregate`: counted in de-identified totals (required to join).
   - `care_management` (insurers only, optional, revocable): named follow-up by the insurer's care managers.
2. **Small numbers are hidden.** Every count and rate with fewer than the organisation's minimum cohort
   (default 10, never below 5) is returned as suppressed. No slicing finer than programme.
3. **Employers never see individuals.** Eligibility lists they upload are theirs; whether a named employee
   joined a diabetes programme is never shown, because that reveals a condition.
4. **No underwriting.** Data may not be used for premiums, cover decisions or employment decisions
   (contract + DPA clause; shown on every export).
5. **No clinical writes.** Partners never touch charts, prescriptions or notes. Care managers log outreach only.
6. **Everything is audited.** Every partner read of member-level data writes an `AuditEvent` the org admins
   and Anixi ops can see.
7. **One account, one role.** Partner users are `staff` accounts with `joinIntent` `insurance_partner` or
   `corporate_partner`. The portal signs in with `X-Client: partner-web`, which only allows `staff`.

## 2. End to end journeys

### A. Partner onboarding
1. Partner signs up on the portal (`/apply`), choosing Insurance or Corporate.
2. Fills the application: legal name, registration number (CIPC, or CMS registration for schemes),
   linked medical scheme (insurers), size, contact, programmes of interest.
3. Anixi ops reviews in the admin panel (Partners > Insurance & Corporate), checks registration,
   records the signed DPA and contract dates, approves or rejects with a reason.
4. Approval creates the organisation and makes the applicant its owner. Applicant is emailed.

### B. Team
Owner invites colleagues by email with a role. The invitee signs up or signs in, accepts, and lands in the org.
Roles: `owner`, `admin`, `analyst`, `care_manager` (insurance only). See the permission matrix in section 4.

### C. Programmes
1. Partner creates a programme: kind (chronic care, wellness, mental wellbeing, screening), conditions,
   what is covered (Ayah premium, teleconsults per year, pharmacy delivery, screenings), dates,
   enrolment mode (join code, eligibility list, or both), and for insurers whether care management is offered.
2. Partner submits it. Anixi ops activates it once the contract covers it (benefits cost money).
3. Active programmes get a join code and a deep link `anixihealth://benefits/join?code=XXXX`.

### D. Eligibility
Partner uploads a CSV (member number, email, phone, ID number, name, dependant code, employee number).
ID numbers are stored only as a salted hash. Warriors are matched by scheme + member number, email, phone or ID hash,
at upload and whenever a Warrior signs up or edits their medical aid.

### E. Warrior enrolment (mobile)
1. Warrior sees **Benefits** in the app: programmes they are eligible for (matched) or can join with a code.
2. Opens a programme: who sponsors it, what is covered, exactly what is shared, and that they can leave any time.
3. Accepts (aggregate), and for insurers may also tick care management.
4. Can change the care-management choice or withdraw at any time; withdrawal stops all sharing immediately.
5. Ayah knows the Warrior's benefits and can explain them ("Your employer covers 4 teleconsults a year").

### F. Care (doctors)
The doctor portal shows a programme badge on the Warrior's chart and what is covered, so doctors can use
covered teleconsults and screenings. Nothing flows from the chart to the partner except the aggregate metrics.

### G. Outcomes
Overview and Outcomes pages per programme: enrolled, active, engaged in the last 30 days, adherence rate,
BP control, glucose in range, mood trend, escalations, visits completed and no-shows, all suppressed under the
minimum cohort. CSV export with the no-underwriting notice.

### H. Care management (insurers)
Care managers see only Warriors with `care_management` consent: name, programme, risk signals (missed doses,
uncontrolled BP, open escalations; categories and dates, never notes), and an outreach log. Every view is audited.

### I. Ops (admin panel)
Applications, organisations (status, suspend, DPA, minimum cohort), programme activation, eligibility imports,
enrolment counts and the partner audit trail. New admin permission `managePartners`.

## 3. Phases

| Phase | Scope |
|---|---|
| **1 (this build)** | Backend domain + APIs; this portal (apply, review, overview, programmes, eligibility, outcomes, care management, team, reports, audit, settings); admin review and activation; mobile Benefits + consent; doctor badge; Ayah benefits tool and ops tool; migrate old `employers` data |
| 2 | Employer campaigns and nudges (template approval), screening days, per-member-per-month invoicing to sponsors, Ayah Partner Insights agent (aggregate tools only), network practices (DSP) and referral into network |
| 3 | Insurer integration API (keys, webhooks, FHIR bulk export of consented data), eligibility SFTP, claims switch and pre-authorisation, lab results (HbA1c) feeds |

## 4. Permission matrix

| Permission | owner | admin | analyst | care_manager |
|---|---|---|---|---|
| viewOverview / viewOutcomes | yes | yes | yes | yes |
| exportReports | yes | yes | yes | no |
| manageProgrammes | yes | yes | no | no |
| manageEligibility | yes | yes | no | no |
| manageTeam | yes | yes (not owners) | no | no |
| manageOrganization | yes | no | no | no |
| careManagement (insurers) | yes | no | no | yes |
| viewAudit | yes | yes | no | no |

## 5. Backend (`anixi-backend/apps/sponsors`)

Models: `SponsorApplication`, `SponsorOrganization`, `SponsorMember`, `SponsorProgramme`,
`EligibilityImport`, `EligibilityRecord`, `SponsoredEnrolment`, `SponsorConsentEvent`, `CareOutreachNote`.
The old `apps/employers` rows are copied into organisations of kind `employer`; its endpoints stay until the
doctor portal's `/employer` page redirects here, then they are removed.

### API (all JSON envelopes `{ success, data, error, metadata }`)

Partner portal (`X-Client: partner-web`):
- `POST /api/v1/sponsors/applications/`, `GET /api/v1/sponsors/applications/me/`
- `GET /api/v1/sponsors/mine/`: my organisations with role and permissions
- `GET|PATCH /api/v1/sponsors/{orgId}/`
- `GET /api/v1/sponsors/{orgId}/overview/`
- `GET|POST /api/v1/sponsors/{orgId}/team/`, `PATCH|DELETE /api/v1/sponsors/{orgId}/team/{memberId}/`
- `GET /api/v1/sponsors/invites/{token}/` (public preview), `POST /api/v1/sponsors/invites/accept/`
- `GET|POST /api/v1/sponsors/{orgId}/programmes/`, `GET|PATCH .../programmes/{id}/`, `POST .../programmes/{id}/submit/`
- `GET /api/v1/sponsors/{orgId}/eligibility/`, `POST .../eligibility/import/`, `GET .../eligibility/imports/`,
  `DELETE .../eligibility/{id}/`
- `GET /api/v1/sponsors/{orgId}/outcomes/?programmeId=&days=90`, `GET .../reports/outcomes.csv`
- `GET /api/v1/sponsors/{orgId}/care-management/members/`, `GET .../members/{enrolmentId}/`,
  `POST .../members/{enrolmentId}/outreach/`
- `GET /api/v1/sponsors/{orgId}/audit/`

Warrior app (`patient-mobile`):
- `GET /api/v1/sponsors/me/benefits/`
- `POST /api/v1/sponsors/me/join-code/` (preview a programme from a code)
- `POST /api/v1/sponsors/me/enrolments/`, `PATCH /api/v1/sponsors/me/enrolments/{id}/`,
  `POST /api/v1/sponsors/me/enrolments/{id}/withdraw/`

Doctor portal: `GET /api/v1/sponsors/patients/{patientId}/programmes/` (clinicians with chart access).

Admin panel: `/api/v1/sponsors/admin/applications/` (+ `approve/`, `reject/`), `/admin/organizations/`,
`/admin/organizations/{id}/`, `/admin/programmes/?status=`, `/admin/programmes/{id}/activate/`, `/admin/programmes/{id}/close/`.

Agents: `GET /internal/v1/patients/{id}/benefits/`.

## 6. This repo

React 19, Vite, TypeScript, Tailwind, React Router 7, TanStack Query, Vitest. Same envelope and token
refresh behaviour as the doctor portal, `X-Client: partner-web`, API at `VITE_ANIXI_API_URL`.

Routes: `/login`, `/apply`, `/application`, `/invite/:token`, `/orgs`, and per organisation
`/o/:orgId/` overview, `programmes`, `programmes/:id`, `eligibility`, `outcomes`, `care` (insurers),
`team`, `reports`, `audit`, `settings`. Navigation hides what the member's permissions do not allow;
the API enforces it regardless.

## 7. Compliance

- ROPA: new processing activity "Sponsored programmes" (purpose, categories, consent basis, retention).
- DPA with every partner (operator terms), signed date recorded before approval.
- Retention: enrolment and consent events kept for 5 years after programme end; outreach notes 5 years;
  eligibility rows deleted 90 days after the partner removes them.
- Data stays in `af-south-1`. Exports carry the no-underwriting notice.

## 8. Ayah on the partner portal

Ayah must not appear on care, occupational or eligibility pages. Occupational records and FHIR stay closed to Ayah.

If Ayah ever writes a programme narrative, Django checks it first (`apps/sponsors/services/narrative.py`, `POST .../outcomes/narrative-check/`):

1. Every number in the text must appear as a **non-suppressed** cell in the outcomes payload.
2. No figure may come from a group under the minimum cohort size (those cells are already `suppressed: true`).
3. There is no arithmetic across cells: sums, differences and invented rates are refused.

Partners still only see de-identified totals. Employers never see diagnoses, notes, prescriptions or chronic-programme membership.

## 9. Status (25 October 2026)

Phase 1 is built on local branches, not yet pushed:

| Repo | Branch | What |
|---|---|---|
| anixi-backend | `feat/insurance-corporate-partners` | `apps/sponsors` (models, APIs, consent, outcomes, care management, emails via Celery, legacy employer copy) |
| anixi-partners | `dev` | This portal |
| anixi-admin-panel | `feat/insurance-corporate-partners` | Ops review: applications, organisations, programme activation |
| anixi-mobile-expo | `feat/insurance-corporate-partners` | Benefits area, consent sheet, join by code or link |
| anixi-portal | `feat/insurance-corporate-partners` | Sponsored care card on the chart; `/employer` redirects here |
| anixi-agents | `feat/insurance-corporate-partners` | `get-my-benefits` tool for Ayah |

Before production:
- Create the GitHub repo and hosting for this portal (`partners.anixihealth.com`), set `VITE_ANIXI_API_URL`.
- Backend env: `PARTNERS_WEB_URL`, add the portal origin to `CORS_ALLOWED_ORIGINS`; a Celery worker must be running for partner emails.
- Grant `managePartners` to the ops people who run partnerships (super admins have it).
- Legal: DPA template with the no-underwriting clause; privacy notice section for sponsored programmes.
- Ops review of any copied legacy employers (they start suspended).
- Known limit: "joined" minus "active" can show how many people left even when "left" is hidden. It never says who.
