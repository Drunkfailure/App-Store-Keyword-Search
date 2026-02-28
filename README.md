# App Store Keyword Search

A simple web app to visualize and process App Store (Apple) keywords: see popularity/difficulty via the Apple Search Ads API, find top apps for a keyword, and extract visible “keywords” from app store pages (subtitle, description, category).

## Features

- **Keyword metrics** – When [Apple Search Ads API](#apple-search-ads-api-optional) is configured, the app can show keyword-related info (popularity/difficulty are available in the Ads UI; the API typically needs campaign context for report data).
- **Top apps by keyword** – Uses the official [iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/) to list top apps for a given keyword (no API key required).
- **Keyword extraction** – For any app in the list, scrape its App Store page and extract words from the subtitle, description, and category (the store does not expose the app’s hidden keyword metadata).

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:4052](http://localhost:4052), enter a keyword (e.g. `fitness`, `notes`), choose a country, and click **Search**. You’ll see:

1. Keyword metrics (or a message if Apple Ads is not configured).
2. Top apps for that keyword; click an app to load and view extracted keywords.

## Apple Search Ads API (optional)

For keyword popularity/difficulty from Apple:

1. In [Apple Search Ads](https://searchads.apple.com/), create an API key (Team ID, Key ID, Client ID, private key).
2. Copy `.env.example` to `.env` and set:

   - `APPLE_ADS_CLIENT_ID`
   - `APPLE_ADS_TEAM_ID`
   - `APPLE_ADS_KEY_ID`
   - `APPLE_ADS_PRIVATE_KEY` (PEM string; you can use `\n` for newlines)
   - `APPLE_ADS_ORG_ID` (your organization ID)

3. Restart the server.

Even without these variables, the app works for **searching keywords** and **viewing top apps + extracted keywords**.

## Tech stack

- **Backend:** Node.js (ES modules), Express, `node-fetch`, `cheerio`, `jsonwebtoken`
- **Frontend:** Vanilla HTML/CSS/JS, no build step
- **Data:** iTunes Search API (apps), optional Apple Search Ads API (metrics), scraper for app page text

## Project structure

```
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── server/
│   ├── index.js
│   ├── routes/
│   │   ├── keywords.js
│   │   └── apps.js
│   └── services/
│       ├── appleAds.js   # Apple Search Ads token + keyword metrics
│       ├── itunes.js     # App Store search
│       └── scraper.js    # App page scrape + keyword extraction
├── .env.example
├── package.json
└── README.md
```

## Google Play (future)

The same workflow (keyword → popularity/difficulty → top apps → keyword extraction) can be added later for Google Play.
