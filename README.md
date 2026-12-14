# abtest-checkout-extension

A Claude Code skill for building Shopify checkout extensions (Checkout UI extensions or Shopify Functions) that run only for A/B test visitors. The A/B test JS writes a cart attribute or line item properties, and the extension is gated on that.

- `SKILL.md`: the skill definition (a gated, step-by-step workflow)
- `GUIDE.md`: setup and usage guide for the team
- `templates/`: starter code for the A/B test control/variation JS, the checkout UI gate and the function gate

## Install

Copy this folder to `~/.claude/skills/abtest-checkout-extension/`.

The dev store's storefront password is not in this repo. Ask your lead for it.
