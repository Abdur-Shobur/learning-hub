# Step 1 — Windows setup

কোড, কমান্ড এবং প্রয়োজনীয় টার্ম ইংরেজিতেই রাখা হয়েছে, যাতে সরাসরি কপি-পেস্ট করে কাজ করতে পারেন।

PNPM ব্যবহার করলেও Shopify CLI নিজে PNPM-এর উপর নির্ভরশীল নয়। CLI ইনস্টলের জন্য **npm** ব্যবহার করাই সহজ ও অফিসিয়াল পদ্ধতি।

### চেক করুন

PowerShell খুলে চালান:

```text
node -v
pnpm -v
git --version
```

### Shopify CLI ইনস্টল

```bash
npm install -g @shopify/cli@latest
```

চেক:

```bash
shopify version
```

### Practice

তিনটি version command সফলভাবে চালান, তারপর `shopify version` দেখুন।
