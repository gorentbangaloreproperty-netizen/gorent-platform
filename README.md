# GoRent platform starter

A responsive React + Vite rental listing website and founder admin starter connected to Supabase.

## Important status
This is a working starter source package, not a deployed live website. Your old `gorent.rent` domain is not changed. To publish at that domain, you need access to its registrar/DNS settings.

## 1. Configure Supabase
1. Copy `.env.example` to `.env`.
2. Keep the provided Supabase project URL.
3. Paste your Supabase **publishable** key as `VITE_SUPABASE_ANON_KEY`.
4. Do not add a service-role/secret key to this frontend.

## 2. Install and run
Install Node.js 20+ on a computer, then:
```bash
npm install
npm run dev
```
Open the local URL printed by Vite. For a production build:
```bash
npm run build
```
The output is in `dist/`.

## 3. Supabase checks before launch
- Confirm the `profiles` row for your founder email has role `admin`.
- Confirm the founder user can sign in using the password set in Supabase Auth.
- Confirm Storage bucket `property-images` exists and is public for image viewing.
- Confirm storage policies allow only the admin profile to upload/update/delete.
- Add a SELECT policy for `profiles` so an authenticated user can read their own row (already created in the earlier setup).
- Add public INSERT policy for `enquiries` and public SELECT policy for available `properties` (already created in earlier setup).

## 4. Domain
Deploy `dist/` to a static host such as Netlify or Vercel. Then configure `gorent.rent` DNS only when you have access to the domain account. Keep the existing site live until the new one is tested.

## 5. Limitations in this starter
- This is an MVP starter. It does not yet include editing property details, full enquiry management screens, video uploads, OTP verification, or production abuse protection.
- WhatsApp number is set to the GoRent public contact number `8095903750` by default. Change `VITE_WHATSAPP_NUMBER` if needed.
- Existing website content has not been imported because the old site admin/content export has not been provided.
