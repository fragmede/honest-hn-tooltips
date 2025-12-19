# Honest HN Original Titles

A Chrome extension that shows the original Hacker News titles as tooltips when hovering over headlines on the [Honest HN](https://dosaygo-studio.github.io/hn-front-page-2035/news-honest.html) parody page.

## What it does

Honest HN rewrites HN headlines to be more... honest. This extension lets you see what the original title was by hovering over any headline.

## Installation

1. Clone or download this repository
    A. Read the content.js and confirm me and Claude aren't hacking your shit
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (top right toggle)
4. Click "Load unpacked"
5. Select the folder containing this extension

## How it works

- Runs automatically on the Honest HN page
- Extracts post IDs from the page
- Fetches original titles from the [Hacker News API](https://github.com/HackerNews/API)
- Displays original titles in a tooltip on hover

## Files

- `manifest.json` - Extension configuration (Manifest V3)
- `content.js` - Main logic for fetching and displaying titles
- `tooltip.css` - Tooltip styling
