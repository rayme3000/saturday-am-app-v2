This file is a merged representation of a subset of the codebase, containing specifically included files, combined into a single document by Repomix.
The content has been processed where content has been compressed (code blocks are separated by ⋮---- delimiter).

# File Summary

## Purpose
This file contains a packed representation of a subset of the repository's contents that is considered the most important context.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Only files matching these patterns are included: package.json, tsconfig*.json, vite.config*, supabase/config.toml, supabase/functions/create-checkout-session/**, supabase/functions/stripe-webhook/**, supabase/functions/cancel-subscription/**
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Content has been compressed - code blocks are separated by ⋮---- delimiter
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
supabase/
  functions/
    cancel-subscription/
      index.ts
    create-checkout-session/
      index.ts
    stripe-webhook/
      index.ts
  config.toml
package.json
tsconfig.app.json
tsconfig.json
tsconfig.node.json
vite.config.ts
```

# Files

## File: supabase/config.toml
```toml
[functions.moderate-comment]
enabled = true
verify_jwt = false
import_map = "./functions/moderate-comment/deno.json"
entrypoint = "./functions/moderate-comment/index.ts"

[functions.create-checkout-session]
enabled = true
verify_jwt = false
entrypoint = "./functions/create-checkout-session/index.ts"

[functions.stripe-webhook]
enabled = true
verify_jwt = false
entrypoint = "./functions/stripe-webhook/index.ts"
```

## File: package.json
```json
{
  "name": "saturday-am-app-2-0",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint .",
    "preview": "vite preview"
  },
  "dependencies": {
    "@aws-sdk/client-s3": "^3.1058.0",
    "@supabase/supabase-js": "^2.106.2",
    "framer-motion": "^12.40.0",
    "lucide-react": "^1.17.0",
    "react": "^19.2.6",
    "react-dom": "^19.2.6",
    "react-easy-crop": "^6.0.2",
    "react-virtuoso": "^4.18.10",
    "react-zoom-pan-pinch": "^4.0.3"
  },
  "devDependencies": {
    "@eslint/js": "^10.0.1",
    "@tailwindcss/postcss": "^4.3.0",
    "@types/node": "^24.12.3",
    "@types/react": "^19.2.14",
    "@types/react-dom": "^19.2.3",
    "@vitejs/plugin-react": "^6.0.1",
    "autoprefixer": "^10.5.0",
    "eslint": "^10.3.0",
    "eslint-plugin-react-hooks": "^7.1.1",
    "eslint-plugin-react-refresh": "^0.5.2",
    "globals": "^17.6.0",
    "postcss": "^8.5.15",
    "tailwindcss": "^4.3.0",
    "typescript": "~6.0.2",
    "typescript-eslint": "^8.59.2",
    "vite": "^8.0.12",
    "vite-plugin-pwa": "^1.3.0"
  }
}
```

## File: tsconfig.app.json
```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "types": ["vite/client"],
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src", "tailwind.config.js", "postcss.config.js"]
}
```

## File: tsconfig.json
```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

## File: tsconfig.node.json
```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "module": "esnext",
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
```

## File: supabase/functions/cancel-subscription/index.ts
```typescript
// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
⋮----
// Fallback: Lookup Stripe customers by email if subscription ID wasn't stored on profile
⋮----
// Free trial or explicit admin immediate cancel: cancel immediately so $0 is ever charged
⋮----
// Paid active cycle: turn off auto-renewal at period end so user keeps benefits they paid for
⋮----
// Trial canceled immediately -> downgrade right away so $0 is billed
⋮----
// Active paid plan or non-recurring prepaid bundle/code -> keep PLUS active until period end, mark auto-renew canceled
```

## File: supabase/functions/create-checkout-session/index.ts
```typescript
// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
⋮----
// Official Dev Infrastructure Stripe Connect Account (Locked 7.5% App-Wide)
⋮----
const MAX_CREATOR_POOL_PERCENT = 100 - SAT_AM_MIN_GROSS_PERCENT - DEV_CUT_PERCENT; // 42.5%
⋮----
const resolveStripeAccount = (creatorName?: string, passedAccountId?: string): string =>
⋮----
const computeStripeFeeCents = (grossCents: number): number =>
⋮----
const computeGrossedUpTipCents = (baseTipCents: number): number =>
⋮----
const ensureDynamicYear1Coupon = async (
  rawKey: string,
  promoCodeRaw: string,
  amountOffCents: number,
  displayLabel: string
): Promise<{ couponId: string; debug: string }> =>
⋮----
// =========================================================================
// ADMIN ACTION: LIVE DEV SPLIT AUDIT & CATCH-UP RECONCILIATION (7.5% LOCKED)
// =========================================================================
⋮----
// =========================================================================
// CHECK BUYER'S LIVE PLUS TIER IN SUPABASE (SERVER-VERIFIED 3-TIER PRICING)
// =========================================================================
⋮----
// =========================================================================
// SERVER-SIDE AUTHORITATIVE PRICE, 3-TIER VIP DISCOUNT & SPLIT VERIFICATION
// =========================================================================
⋮----
const buildParams = async (includeConnectTransfer: boolean, attachCoupon: boolean) =>
⋮----
// 1. DIRECT CREATOR TIP / DONATION
⋮----
// 2. MULTI-CREATOR STORE BUNDLES, DIGITAL ITEMS & BOOSTER PACKS
⋮----
// 3. RECURRING SUBSCRIPTIONS (MONTHLY $1.99 | ANNUAL $19.99 | HYPE STARTER BUNDLE)
⋮----
// === END OF create-checkout-session ===
```

## File: supabase/functions/stripe-webhook/index.ts
```typescript
// @ts-nocheck
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
⋮----
const MAX_CREATOR_POOL_PERCENT = 42.5; // 100% - 50% Sat AM Min - 7.5% Dev
⋮----
const buildCreatorReferralCode = (rawCreatorName?: string): string =>
⋮----
const getCreatorReferralCodeVariants = (rawCreatorName?: string): string[] =>
⋮----
const computeStripeFeeCents = (grossCents: number): number =>
⋮----
async function verifyStripeWebhookSignature(
  rawBody: string,
  sigHeader: string,
  secret: string
): Promise<boolean>
⋮----
async function fetchOfficialStarterBundleProduct()
⋮----
async function deliverStarterHypeBoxOncePaid(opts: {
  userId: string;
  subscriptionId: string;
  starterHypeBoxId?: string;
  subPromoCfg?: any;
  markEditionOwned?: boolean;
})
⋮----
async function deliverSingleRandomLoyaltyBox(opts: {
  userId: string;
  promoTag: string;
  title: string;
  senderMessage: string;
  boxSkin?: string;
  ultraOdds?: number;
})
⋮----
const resolvePartnerByNameOrCode = async (
      nameOrEmail?: string,
      referralCode?: string
    ): Promise<{ connectId: string; partnerName: string; role: string }> =>
⋮----
const executeStripeTransfer = async (opts: {
      destinationAcct: string;
      amountCents: number;
      description: string;
      sourceChargeId?: string;
      idempotencyKey: string;
      metadata?: Record<string, string>;
    }) =>
⋮----
const buildTransferBody = (includeSourceTx: boolean) =>
⋮----
const checkChargeAlreadyHasDevAutoSplit = async (
      chargeId?: string,
      subscriptionId?: string
    ): Promise<{ hasAutoDevSplit: boolean; resolvedChargeId: string }> =>
⋮----
const processSubscriptionPayoutSplits = async (opts: {
      uniqueEventId: string;
      amountPaidCents: number;
      sourceChargeId?: string;
      subscriptionId?: string;
      billingReason?: string;
      subMetadata: Record<string, any>;
    }) =>
const fetchCustomerEmailFromStripe = async (customerId: string): Promise<string> =>
⋮----
const downgradeUserPreserveStats = async (
      userId: string,
      customerEmail: string,
      reasonStatus: string
    ) =>
⋮----
// 0. 7-DAY PRE-RENEWAL HYPE BOX (`invoice.upcoming`)
⋮----
// A. PAID SUBSCRIPTION INVOICES (IMMEDIATE, TRIAL CONVERSIONS, RENEWALS & LOYALTY DROPS)
⋮----
// Unadvertised Loyalty Drops for Monthly PLUS subscribers:
// • Month 3 (3rd paid invoice): Official AM+ Starter Bundle (or 1-Item Random Box if already owned)
// • Month 6 (6th paid invoice): 1-Item Random Loyalty Box
⋮----
// B. CANCELLATIONS, MISSED PAYMENTS & SUBSCRIPTION STATUS UPDATES
⋮----
const resolveChargeIdFromPaymentIntent = async (paymentIntentId?: string): Promise<string> =>
⋮----
// CASE 1: MULTI-CREATOR STORE BUNDLES, STARTER BUNDLES, DIGITAL ITEMS & BOOSTERS
⋮----
// Only grant/extend 1-Year PLUS subscription when bought at full non-sub price!
⋮----
// CASE 2: CREATOR DONATION / TIP & FAN MAIL NOTIFICATION
⋮----
// CASE 3: SATURDAY AM+ SUBSCRIPTION CHECKOUT (INCLUDING 3-DAY FREE TRIAL & UPGRADES)
⋮----
// === END OF stripe-webhook ===
```

## File: vite.config.ts
```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
⋮----
maxAgeSeconds: 30 * 24 * 60 * 60 // 30 Days
⋮----
maxAgeSeconds: 365 * 24 * 60 * 60 // 1 Year
⋮----
manualChunks(id)
```
