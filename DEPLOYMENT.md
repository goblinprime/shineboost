# Deployment Configuration for Referral Links

This document explains how to fix the 404 error when sharing referral links.

## Problem

When someone clicks a referral link like `https://yourdomain.com/auth?ref=ABC123`, they get a 404 error because the server tries to find a file at `/auth` instead of serving the React app.

## Solution

This is a Single Page Application (SPA), so all routes need to be handled by `index.html`. Use the appropriate configuration file based on your deployment platform:

### Google App Engine

Use `app.yaml` (already created). Deploy with:
```bash
gcloud app deploy
```

### Google Cloud Run

Use `server.js` (already created). You'll need to:
1. Install express: `npm install express` (or add it to package.json)
2. Update your `package.json` to include a start script:
   ```json
   "scripts": {
     "start": "node server.js"
   }
   ```
3. Build your app: `npm run build`
4. Deploy with Cloud Run

**Note:** If you're using a static hosting service, you typically don't need `server.js`. Use the appropriate config file for your platform instead.

### Vercel

Use `vercel.json` (already created). No additional steps needed - Vercel will automatically use this file.

### Netlify

Use `public/_redirects` (already created). This file will be copied to the dist folder during build.

### Apache Server

Use `public/.htaccess` (already created). Make sure mod_rewrite is enabled on your server.

### Other Platforms

For other platforms, ensure that:
- All routes (except static assets) serve `index.html`
- The server returns a 200 status code, not a redirect (to preserve the URL)

## Testing

After deploying, test your referral links:
1. Copy a referral link from the dashboard
2. Open it in an incognito/private window
3. You should see the auth page with the referral code pre-filled
4. No 404 errors should occur
