# Step 7 — Rules ও package.json টিপস

Cursor project-এ `SHOPIFY_RULES.md` রাখবেন। সেখানে নির্দেশনা থাকবে:

* Existing Liquid functionality নষ্ট করা যাবে না
* নতুন section reusable হতে হবে
* Mobile responsive হতে হবে
* SEO friendly হতে হবে
* Live theme-এ সরাসরি deploy করা যাবে না
* Publish করার আগে approval নিতে হবে

### package.json আছে কি?

Theme-এর মধ্যে যদি `package.json` থাকে — যেমন Tailwind CSS, Vite, PostCSS বা অন্য build tools — তাহলে PNPM দিয়ে সেগুলো পরিচালনা করা যায়।

শুধু Liquid theme হলে আলাদা করে PNPM প্রয়োজন নেই। Shopify CLI ইনস্টলের জন্য npmই যথেষ্ট।

### Practice

নিজের theme-এ `package.json` আছে কি নেই চেক করুন। থাকলে কোন build tool ব্যবহার হচ্ছে নোট করুন।
