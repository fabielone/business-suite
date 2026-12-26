---
updated: 2026-12-26
kind: requirements
lifecycle: current
project: "business-suite"
aliases: ["Wezut food operations"]
---
# Food operations in Wezut

← [Wezut hub](<business-suite hub.md>) · salad.mx hub (Obsidian reference) · [Wezut modules and workflows](<business-suite modules and workflows.md>)

**Confirmed 2026-12-12:** standalone CocinaCostos is retired. Recipes, purchasing/costing, kitchen/delivery and related business operations belong to Wezut. Cápsula's full food/POS/cash-shift/staff-time launch scope remains confirmed. This is the current capability owner, not a claim that a new kitchen backend already exists.

## Product responsibilities

| Area | Behavior to preserve | Owning boundary |
|---|---|---|
| Purchases | Fast receipt/total capture with optional itemized ingredient lines, supplier/category, units and price history; total-only records stay visibly unallocated | Purchasing/expenses retain who paid, receipt/review and reimbursement distinctions |
| Recipes | Ingredients, custom unit conversion (g/kg, ml/l, pieces and packs), yield/waste, portions and nested sub-recipes | Versioned recipes; detect cycles and invalid units; historical cost/price evidence must not silently change |
| Menu planning | Recipes × planned portions, expected cost and a shopping list accounting for available stock | Food planning consumes explicit inventory facts; no stock claim from purchases alone |
| Production | Batches and portions, ingredient consumption/waste, menu-item-to-recipe mapping and per-location stock | Inventory movements are traceable; avoid counting batch cost again as a second expense |
| Orders and kitchen | Direct checkout or quoted orders, queue by business/location, preparation status/ETA, pickup/delivery, cancellation, sold-out items and temporary pause | Orders/fulfillment own state; payment method or delivery status alone never proves money received |
| POS and cash | Counter cash sales, shifts, cash movements, staff permissions; each device can complete cash sales offline and reconcile later | Backend modules and channels (Obsidian reference) owns offline invariants; no silent loss/duplicate sale during sync |
| Delivery/work | Stops, quantities, vehicle, odometer or deliberately permitted location, distance/time and extras | Work/resources own trip facts; costing applies a stated allocation basis |
| Clients and collections | Meal contracts, delivery quantities, due dates, receipts and partial allocations | [Wezut money and reimbursements](<business-suite money and reimbursements.md>) owns obligations/payment semantics; a simplistic sales-minus-payments total is insufficient |
| Staff/time | Assignments, shifts, timers/manual time, approval/corrections and labor costing | Existing Wezut permission, privacy and payroll-integration boundaries apply |

## Cost and reporting rules

Keep **cash movement**, **inventory acquired/consumed**, **theoretical recipe cost** and **allocated operating cost** distinct. Show the chosen period, business, channel/client, currency and costing basis. Historical meal-service example amounts were illustrative, not Cápsula prices or a production seed.

Support cost/portion, ingredient and packaging cost, delivery/labor allocation, receivables aging, price history, supplier spend, and explained actual-versus-theoretical variance. Recipe cost accounts for quantity/unit/yield; nested recipes need a consistent basis. A suggested price may use cost ÷ (1 − target margin) with validated inputs and an explicitly chosen rounding rule; it never automatically reprices an agreed order. Example margin targets, percent-alert thresholds and receipt OCR remain configurable proposals. Dashboards must link numbers to underlying records and label missing/unallocated costs.

## Website and kitchen contract

salad and Wezut integration (Obsidian reference) owns merchant-site adoption. Public websites submit commands to the authoritative Wezut API; business/location/channel, server prices, item/recipe mapping and idempotency must be explicit. For a temporary legacy adapter, preserve stable external order/item/store/event IDs and versions. Verify signed raw-body events, durably deduplicate event IDs, reject unauthorized/stale transitions, and reconcile retries/out-of-order events. Do not create two independently editable order/payment ledgers.

Kitchen transitions must distinguish received/preparing, ready-for-pickup or out-for-delivery, delivered and cancelled. The exact existing Salad status spellings and backward-compatibility mappings must be inspected in the integration task. The customer tracker must show authorized status and ETA changes. Third-party delivery-platform orders stay outside an adapter until their own contract is implemented.

## Scope and open choices

Cápsula is the Colima burger pilot; Salad's builder, nutrition/allergens, branches and later partners/weekly plans stay in its own notes. Device/printer workflow, stock conflict handling, cash-shift exceptions, real payment accounts and notification channels require detailed contracts. Receipt OCR, automated reminders, suggested shopping/price alerts, fiscal exports and broad SaaS packaging remain proposals. No standalone CocinaCostos work, automatic old-data import, receiver activation or service removal is authorized here.
