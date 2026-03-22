---
name: funding-search
description: Search the KrystalBallz startup funding database for companies, investors, sectors, and funding rounds.
---

## When to Use

Use the `funding_search` tool when the user asks about:

- Recent startup funding rounds or investments
- Who invested in a specific company or sector
- Funding activity in a particular sector (AI, healthcare, fintech, etc.)
- Series A/B/C round details
- Funding trends over a time window

## Parameters

| Parameter  | Type   | Description                                               |
| ---------- | ------ | --------------------------------------------------------- |
| `query`    | string | Text search across company names, descriptions, investors |
| `sector`   | string | Filter by sector (e.g. "AI", "healthcare")                |
| `series`   | string | Filter by round type (e.g. "Seed", "Series A")            |
| `investor` | string | Filter by investor name (partial match)                   |
| `days`     | number | Lookback window in days (default 30)                      |
| `limit`    | number | Max results (default 10, max 50)                          |

At least one parameter is required.

## Example Queries

Search by text:

```json
{ "query": "autonomous vehicles" }
```

Filter by sector and series:

```json
{ "sector": "AI", "series": "Series A" }
```

Find a specific investor's deals in the last 7 days:

```json
{ "investor": "Sequoia", "days": 7, "limit": 20 }
```

## Response Format

Each result contains:

- `company_name` — the funded company
- `funding_amount` — round size (e.g. "$750M")
- `series` — round type (e.g. "Series C")
- `sector` — industry sector
- `investors` — participating investors
- `date` — funding date (YYYY-MM-DD)
- `source` — news source
- `description` — brief summary

The tool has a 10-second timeout and returns at most 50 results.
