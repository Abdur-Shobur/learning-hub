# Bonus — SHOPIFY_RULES.md

Shopify Liquid theme developer হিসেবে এই rules অনুসরণ করুন।

### Project

* Platform: Shopify
* Architecture: Shopify Liquid
* Languages: Liquid, HTML, CSS, JavaScript
* Development environment: Shopify CLI
* Editor: Cursor

### Rules

1. Always inspect the existing theme structure before modifying code.
2. Preserve existing Shopify Liquid functionality.
3. Never remove existing product, cart, collection or variant functionality.
4. Follow Shopify Liquid syntax and theme conventions.
5. Make sections reusable and configurable.
6. Add appropriate schema settings to new sections.
7. Make all designs responsive for desktop, tablet and mobile.
8. Keep CSS and JavaScript organized.
9. Avoid unnecessary dependencies.
10. Maintain accessibility and SEO best practices.
11. Preserve existing theme settings and merchant customizations.
12. Never modify checkout functionality or payment settings.
13. Do not publish or deploy anything automatically.
14. Explain which files you changed and why.
15. Run Shopify Theme Check when possible.

### Important deployment rule

All changes must first be tested using Shopify CLI development preview or the unpublished preview theme.

Never overwrite or publish the live Shopify theme without explicit approval.

### Practice

এই rules ফাইলটি নিজের Shopify theme repo-তে `SHOPIFY_RULES.md` নামে কপি করে রাখুন।
