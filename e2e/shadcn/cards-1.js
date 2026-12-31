import { expect } from "@playwright/test";

const description = (page) => page.locator('[data-slot="card-description"]');

const unnamedList = "The original list has no name.";

export default {
  "cards/account-access": {},
  "cards/analytics-card": {
    states: [(page) => expect(description(page)).toHaveText("418.2K Visitors +10%")],
    hidden: { "418.2K Visitors": "The original writes it in one paragraph with the +10% badge." },
  },
  "cards/claimable-balance": {},
  "cards/contribution-history": {},
  "cards/distribute-track": {},
  "cards/dividend-income": {
    hidden: { Holdings: unnamedList },
  },
  "cards/new-milestone": {},
  "cards/notification-settings": {},
};
