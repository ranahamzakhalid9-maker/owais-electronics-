# Owais Electronics: online store

React 19, TypeScript, Tailwind CSS 4, Firebase (Authentication, Firestore, Storage). Dukaan ka naam aur WhatsApp number Admin > Settings se badal sakte hain.

## Foran chalayein (demo mode)

```bash
npm install
npm run dev
```

Firebase ke baghair site demo mode mein chalti hai: sab kuch kaam karta hai, lekin data sirf isi browser mein save hota hai. Admin: `/admin`.

## Firebase jorein

1. https://console.firebase.google.com par project banayein.
2. **Authentication** > Sign-in method > **Email/Password** on karein. Users tab mein apna account banayein.
3. **Firestore Database** banayein (production mode). Region: `asia-south1` Pakistan ke qareeb hai.
4. **Storage** on karein. Is ke liye Firebase ka Blaze (pay as you go) plan chahiye. Budget alert zaroor lagayein.
5. Project settings > Your apps > Web app banayein. Keys `.env.example` ki copy `.env` mein daalein.
6. Security rules lagayein. Is ke baghair live na karein:
   ```bash
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules,storage --project YOUR_PROJECT_ID
   ```
   Agar CLI poochay ke Storage rules ko Firestore parhne ki ijazat deni hai, to haan karein.
7. Khud ko admin banayein: Firestore mein `admins` collection, document ID = aap ke user ka **UID** (Authentication > Users se copy karein). Document mein koi bhi field chalegi, jaise `role: "owner"`.
8. `/admin` par sign in karein, **Settings** save karein (WhatsApp number, address, delivery), phir **Products > Load starter products** dabayein (DD panels aur Anker adapters, aap ki prices ke saath).

## Live karein

**Vercel (behtar):** repo import karein, `.env` wali saari `VITE_...` values Environment Variables mein daalein, deploy. Vercel par product links WhatsApp aur Facebook par tasveer aur price ke saath nazar aate hain (`api/product.js`) aur `/sitemap.xml` khud banta hai.

**Firebase Hosting:** `npm run build && npx firebase-tools deploy --only hosting`. Is mein har product ka alag share preview aur sitemap nahi banta.

Domain lagane ke baad use Authentication > Settings > Authorized domains mein add karein.

## Kaam kaise karta hai

| Cheez | Kaise |
|---|---|
| Order | Firestore mein save hota hai, phir WhatsApp poore message ke saath khulta hai. Customer ko send khud dabana hota hai. |
| Stock | **Confirmed** karne par kam hota hai, **Cancelled** par wapas aata hai. Stock khali ho to ginti nahi dikhti. |
| Best sellers | Confirmed orders se. Pehle order tak "Shop pick" wale products dikhte hain. |
| Reviews | Customer likhta hai, admin approve kare to dikhta hai. |
| Price check | Order ki price catalogue se alag ho to admin mein warning aati hai. |
| Firestore bill | Catalogue browser mein cache hota hai aur sirf tabdeeli par dobara load hota hai. |

## Folders

```
src/pages        customer ke pages
src/admin        admin dashboard
src/components   dobara istemal hone wale hissay
src/lib          data, cart, WhatsApp message, SEO
api              Vercel functions (share preview, sitemap)
firestore.rules  storage.rules   security
```

`public/products` ki tasveerein 3D sample renders hain. Asli products ki photos admin se upload karein.
