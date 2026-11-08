# Step 4 — GitHub backup

লোকাল theme-কে Git দিয়ে backup রাখুন।

```bash
git init
git add .
git commit -m "Initial Shopify theme backup"
```

GitHub-এ একটি **Private Repository** তৈরি করে connect করুন:

```bash
git remote add origin https://github.com/USERNAME/my-shopify-theme.git

git branch -M main

git push -u origin main
```

`USERNAME` ও repo নাম নিজের অনুযায়ী বদলাবেন।

### কেন দরকার?

```text
Local edit
  ↓
Git commit
  ↓
GitHub backup
  ↓
পরে ভুল হলে ফিরে যাওয়া সহজ
```

### Practice

প্রথম commit push করে GitHub-এ ফাইলগুলো দেখা যাচ্ছে কিনা চেক করুন।
