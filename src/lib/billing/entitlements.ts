// Product entitlement seam (plan §7 Phase 3 paywall, Phase 4 billing).
//
// Phase 3 ships paywalled artifacts (the SEO audit PDF, the template
// generator's source code). Whether an org may unlock one is a billing
// decision: Phase 4 wires the subscriptions table (src/lib/db/schema/billing.ts)
// and product entitlements behind this exact function. Until then every
// entitlement check answers false, so the paywall holds and the artifacts
// stay locked. Routes call `hasProductEntitlement` instead of checking
// billing state directly; flipping Phase 4 on means implementing this one
// function (active subscription + product row) without touching endpoints.

export type ProductType = 'ai-chatbot' | 'scheduling' | 'site-template-generator' | 'deep-seo-audit'

/**
 * True when the org's billing entitles it to the product. Phase 3: always
 * false (billing lands in Phase 4). The parameter keeps the call sites
 * stable across that flip.
 */
export function hasProductEntitlement(orgId: string, product: ProductType): boolean {
  void orgId
  void product
  return false
}

/** Machine-readable unlock hint returned with 402 payment_required bodies. */
export const PAYWALL_HINT = {
  billing: 'not_available',
  reason: 'Billing is not enabled yet. The artifact stays locked until Phase 4.',
} as const
