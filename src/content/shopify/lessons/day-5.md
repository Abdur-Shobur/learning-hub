# Step 5 — Permanent preview theme

Live site নষ্ট না করে কাজ করতে unpublished preview theme ব্যবহার করুন।

### Shopify Admin

1. Themes-এ যান
2. একটি unpublished theme তৈরি করুন
3. নাম দিন: `Cursor Development Preview`

### CLI দিয়ে preview theme-এ পাঠান

```bash
shopify theme push --store your-store.myshopify.com --theme YOUR_PREVIEW_THEME_ID
```

`YOUR_PREVIEW_THEME_ID` জায়গায় preview theme-এর ID বসাবেন।

### মনে রাখবেন

```text
theme push → Preview theme
Publish → শুধু approval-এর পর
```

এতে Live website সরাসরি পরিবর্তন হবে না।

### Practice

Preview theme ID নোট করুন এবং একবার নিরাপদ push করে Admin preview চেক করুন।
