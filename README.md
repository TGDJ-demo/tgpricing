# TestGrid Pricing Calculator

Internal quote and sales order builder built with React, TypeScript, and Vite.

## Start locally

```bash
npm install
npm run dev
```

## Deploy to Vercel

Import this folder as a Vercel project. Vercel detects Vite automatically. The build command is `npm run build` and the output directory is `dist`.

## Current pricing defaults

- Device: $3,000 per unit per year
- AI: $3,000 per unit per year
- Audio: $1,000 per unit per year
- Accessibility: $1,000 per unit per year
- Token usage: unlimited

The provided catalog rates are fixed sell prices for TestGrid-supplied devices ($3,000), customer-supplied devices ($1,000), AI seats ($3,000), audio devices ($1,000), and accessibility ($1,000), all per unit per year. Customer-provided LLM reduces the AI seat rate by 50%. Token usage defaults to Unlimited at $0. POS/KIOSK device/scanner and load-test rates are editable because no rates were provided. Multi-year discounts are negotiable and can be entered per quote; there is no preset. Discounts above 20% require Jeff Fleishman's approval. Hosted, On-Premise, and Hybrid deployment options contain their own tiers and premium features. Device, browser, and premium quantities accept whole numbers or `Unlimited`; unlimited quantities need a separately entered annual package price. The Select all premium features control selects every premium checkbox across deployments. Currency selection converts the USD price catalog to USD, AED, EUR, GBP, or INR using indicative rates dated 9 December 2026. Confirm the applicable commercial rate before sending a quote.

## Current data and integration status

Drafts and history save in the local browser. Each quote lists deployment options independently; the recipient can compare each annual subtotal and multi-year value. Professional services remain separate. Sales orders include one chosen deployment option. The **Create HubSpot pull link** button publishes a quote JSON URL that HubSpot can retrieve with `GET /api/quotes?id=...`. Its response includes deployment options with separate totals, services, the sales order, customer details, tax, and itemized line items. The Vercel function stores a published quote for one year using Upstash Redis. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Vercel before using the button. Treat the generated URL as private: anyone who has it can retrieve that quote. The endpoint is a JSON pull API; HubSpot still needs a workflow or integration configured to GET the URL and map the returned fields to a deal property. It does not upload a PDF attachment or create/update a deal automatically. Shared drafts and history, login/access controls, and sequential server-issued quote/order numbers are not configured. The approval name is a typed attestation, not an authenticated identity check; this no-login version cannot prove who entered it.

## HubSpot PDF attachment

Set `HUBSPOT_PRIVATE_APP_TOKEN` and `HUBSPOT_PDF_PROPERTY` in the Vercel project. The private app needs Files write and CRM record write scopes for the selected record type. Create a custom HubSpot file property and put its internal name in `HUBSPOT_PDF_PROPERTY`. In Sales order, enter the HubSpot record ID, choose Deal, Contact, Company, or Ticket, then select **Attach PDF to HubSpot record**. The server uploads the generated PDF privately and sets that record’s file property to the HubSpot file ID.

A fresh page load starts a blank proposal with zero quantities. Use Templates & History to reopen a saved draft.
