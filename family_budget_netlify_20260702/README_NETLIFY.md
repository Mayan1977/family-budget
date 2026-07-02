# Netlify Family Budget App / אפליקציית תקציב ב-Netlify

This version does not use Google Apps Script. Netlify hosts the app, and a Netlify Function connects securely to your Google Sheet.

## Google Sheet

https://docs.google.com/spreadsheets/d/1rzvWcCK4HT0y7Fo9WNxUzcw6zfXkBKDHazKOG271xZY/edit

## One-time Google setup

1. Open Google Cloud Console.
2. Create or choose a project.
3. Enable Google Sheets API.
4. Create a Service Account.
5. Create a JSON key for that Service Account.
6. Copy the Service Account email.
7. Share the Google Sheet with that email as Editor.

## Netlify setup

1. Open Netlify.
2. Add new site.
3. Deploy this folder from Git, or drag/drop the folder as a manual deploy.
4. In Site configuration > Environment variables, add:
   - `GOOGLE_SHEET_ID`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY`
5. Redeploy the site after adding variables.

## Environment values

`GOOGLE_SHEET_ID`

```text
1rzvWcCK4HT0y7Fo9WNxUzcw6zfXkBKDHazKOG271xZY
```

`GOOGLE_SERVICE_ACCOUNT_EMAIL`

Use the `client_email` from the JSON key.

`GOOGLE_PRIVATE_KEY`

Use the `private_key` from the JSON key. Keep the quotes and `\n` line breaks if Netlify accepts them. If you paste it as multiple lines, the app also supports that.

## What the app can do

- Live dashboard from Google Sheets.
- Add expenses, income, transfers, and savings.
- Add planned future expenses.
- Update savings goals.
- English/Hebrew mobile-friendly interface.

## Important

Do not put the Service Account JSON key in the public folder. Use Netlify environment variables only.
