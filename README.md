# Sheet Workspace

Sheet Workspace is a browser-based spreadsheet and image workspace. Open a file, inspect data quality, calculate results with source rows, and review cell edits before applying them.

## Run locally

Use Node.js 22 or newer.

1. Run `npm install`.
2. Run `npm run dev` and open http://127.0.0.1:3000.
3. Choose **Explore the demo**, then **Try a sample**. No account or API key is required for the demo.

Try **Standardize Region labels**, inspect the old and proposed values in **Review**, apply or discard the changes, and try **Undo**. **Total Revenue by Region** calculates across the full sheet. Select a result to show its source rows.

## Accounts and Gemini

Set the following in `.env.local` or the server environment. Keep secret keys outside source control.

```dotenv
GEMINI_API_KEY=
# Optional, if you use a different Supabase project
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
# Optional model override
GEMINI_MODEL=
```

The default Supabase project is the one already used by this app. Sign-in and registration use Supabase Auth. The AI endpoint checks the user's Supabase access token and calls Gemini on the server. If you previously shipped a client-side Gemini key, rotate it in Google AI Studio and replace the server value. The demo and simple calculations continue to work without Gemini.

Saved files use IndexedDB and are scoped to the demo or signed-in account on the current browser. They do not sync across browsers or devices. Download important results for a portable copy. Custom Gemini requests send up to 40 spreadsheet rows or the active image. Supported calculations run over the full sheet. Gemini cell edits are limited to the rows it sees and require review. The table imports the first worksheet of Excel files and exports a new XLSX values grid.

## Build and serve

- `npm run typecheck` checks TypeScript.
- `npm run build` creates the production web bundle.
- `npm start` serves the bundle and the authenticated AI endpoint together. Set `HOST=0.0.0.0` and your platform's `PORT` on a hosted Node service.
- `npm run preview` uses Vite to preview the local build with the same endpoint.

A static-only host can serve the demo but cannot process custom Gemini requests without the matching Node endpoint.

