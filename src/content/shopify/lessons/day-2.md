# Step 2 — Theme লোকালে নিয়ে আসা

D drive ব্যবহার করে project ফোল্ডার বানান।

```bash
D:
mkdir Shopify-Projects
cd Shopify-Projects

mkdir my-shop
cd my-shop
```

### Shopify account login

```bash
shopify auth login
```

### Theme list দেখুন

```bash
shopify theme list --store your-store.myshopify.com
```

`your-store.myshopify.com` জায়গায় নিজের store URL বসাবেন।

### Live theme download

```bash
shopify theme pull --store your-store.myshopify.com --live
```

store name is go

```
https://dev.shopify.com/dashboard/237149722/stores

> click store
> login
> see the url store name is marked in image

https://admin.shopify.com/store/uv1tsu-wa
```

![Store name in Shopify admin URL](/store-name-find.png)

এতে live theme-এর ফাইলগুলো লোকাল ফোল্ডারে চলে আসবে।

### Practice

নিজের store-এ `theme list` চালিয়ে theme ID ও নাম নোট করুন।
