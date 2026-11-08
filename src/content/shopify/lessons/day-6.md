# Step 6 — প্রতিদিনের workflow

নিরাপদ দৈনিক রুটিন:

### 1. Cursor-এ কোড পরিবর্তন

AI দিয়ে Liquid section, CSS, JavaScript পরিবর্তন।

### 2. Local Preview

```bash
shopify theme dev
```

### 3. GitHub Backup

```bash
git add .
git commit -m "Homepage redesign"
git push
```

### 4. Shopify Preview Theme Update

```bash
shopify theme push --theme YOUR_PREVIEW_THEME_ID
```

### 5. Manual Approval

Shopify Admin থেকে Preview করে Publish।

### Simple rule

```text
Edit
  ↓
Local preview
  ↓
Git backup
  ↓
Preview theme
  ↓
Manual publish
```

Live theme-এ সরাসরি overwrite করবেন না।
