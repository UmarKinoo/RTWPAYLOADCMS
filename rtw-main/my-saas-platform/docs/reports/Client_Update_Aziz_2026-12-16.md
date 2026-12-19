# ReadyToWork — Update for Aziz (16 Dec 2026)

Hi Aziz,

Here is a summary of the work since the last update, with the time a developer would normally need for each item (hours are realistic dev effort, billed at USD $25/hr).

---

## A. Already delivered and invoiced (INV-2026-005 — Nov 2026)

| Work | Hours | Amount |
|---|---|---|
| Moderator interview tracking — who rejected (candidate / moderator / employer), outcome history, clearer pending queue, Payload CMS moderator button | 5.0 | $125.00 |
| “Other job” on candidate signup (free-text role when not in the list), incl. production database fix | 2.0 | $50.00 |
| Moderator-only interview confirmation — candidates no longer accept/reject; moderator approval confirms the interview; emails, notifications and labels updated | 4.0 | $100.00 |
| **Feature work subtotal** | **11.0** | **$275.00** |
| Monthly maintenance retainer (separate) | — | $350.00 |
| **Invoice total** | | **$625.00** |

---

## B. Delivered since the last invoice (new)

### 1. Moderators can now see candidates on the website
**Problem:** On the public site, candidate cards and profiles were blurred for everyone except employers, so moderators could not review candidates.

**What changed:**
- Moderators (and admins) now see real candidate cards, search results, full profiles and the homepage candidate block.
- “Add to interview” stays employer-only.
- New **Candidates** link in the moderator navigation.

**Dev time:** **2.0 h** — review gating across list, search, detail and homepage; separate “can view” from “can request interview”; moderator nav; testing and build verification.

### 2. 15% VAT on plan prices
**What changed:**
- Pricing cards show **“+15% VAT”** next to each price (English and Arabic).
- Checkout now charges **plan price + 15% VAT** through MyFatoorah (VAT on its own invoice line). Example: Basic 350 → **402.50 SAR**; Standard 500 → 575; Premium 700 → 805.
- Payment confirmation email shows the amount paid including VAT.

**Dev time:** **3.0 h** — VAT calculation and rounding, MyFatoorah invoice line items, receipt email, pricing label EN/AR, testing.

**Note:** MyFatoorah does not calculate VAT for us — the amount sent to the payment page is the total the customer pays, so VAT is added on our side (plan price + 15% as a separate invoice line).

### 3. Developer handoff document
A short onboarding guide so another developer can run and work on the platform (setup, environment names, commands, key folders, gotchas).

**Dev time:** **1.0 h**

---

## C. Maintenance activity (covered by the monthly retainer — not extra)

- Reviewed production logs: login failures, database timeouts, and stuck pending purchases in the payment reconciliation job (4 old pending purchases need cleanup).
- Confirmed OTP SMS format and settings.
- Supporting moderator accounts (e.g. rejecting a specific interview on request).

**Time:** approx. 1.0 h against the 20-hour monthly allowance.

---

## Hours summary

| Category | Hours | Amount |
|---|---|---|
| Already invoiced (INV-2026-005 features) | 11.0 | $275.00 |
| New feature work since (B) | 6.0 | **$150.00** |
| Maintenance (retainer) | ~1.0 | included in $350/mo |
| **Total feature hours to date (Nov–Dec)** | **17.0** | **$425.00** |

The new feature work (B, $150.00) is not yet invoiced; I can send it as a separate invoice whenever you are ready.

Best regards,
Umar
