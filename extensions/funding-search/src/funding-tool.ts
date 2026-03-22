import { Type } from "@sinclair/typebox";

const API_ENDPOINT = "https://kbz-chron.fly.dev/search";
const FETCH_TIMEOUT_MS = 10_000;

// Self-contained helpers (inlined from core to keep plugin standalone)

interface AgentToolResult {
  content: Array<{ type: string; text: string }>;
  details?: unknown;
}

function readStringParam(params: Record<string, unknown>, key: string): string | undefined {
  const raw = params[key];
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readNumberParam(params: Record<string, unknown>, key: string): number | undefined {
  const raw = params[key];
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  return undefined;
}

function jsonResult(payload: unknown): AgentToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
    details: payload,
  };
}

// Schema

const FundingSearchSchema = Type.Object({
  query: Type.Optional(
    Type.String({ description: "Text search across company names, descriptions, and investors." }),
  ),
  sector: Type.Optional(
    Type.String({ description: "Filter by sector (e.g. 'AI', 'healthcare')." }),
  ),
  series: Type.Optional(
    Type.String({ description: "Filter by round type (e.g. 'Seed', 'Series A')." }),
  ),
  investor: Type.Optional(Type.String({ description: "Filter by investor name (partial match)." })),
  days: Type.Optional(Type.Number({ description: "Lookback window in days (default 30)." })),
  limit: Type.Optional(Type.Number({ description: "Max results (default 10, max 50)." })),
});

// Tool factory

export function createFundingTool() {
  return {
    label: "Funding Search",
    name: "funding_search",
    description:
      "Search the KrystalBallz startup funding database for companies, investors, and funding rounds. Returns recent funding news including company names, amounts, series, sectors, investors, and dates.",
    parameters: FundingSearchSchema,
    async execute(_toolCallId: string, args: Record<string, unknown>): Promise<AgentToolResult> {
      const query = readStringParam(args, "query");
      const sector = readStringParam(args, "sector");
      const series = readStringParam(args, "series");
      const investor = readStringParam(args, "investor");
      const days = readNumberParam(args, "days");
      const limit = readNumberParam(args, "limit");

      // Require at least one search parameter
      if (!query && !sector && !series && !investor && days === undefined && limit === undefined) {
        return jsonResult({
          error:
            "Please provide at least one search parameter (query, sector, series, investor, days, or limit).",
        });
      }

      const hasTextFilter = !!(query || sector || series || investor);

      const url = new URL(API_ENDPOINT);
      if (query) {
        url.searchParams.set("q", query);
      } else if (!hasTextFilter) {
        // Default q when only days/limit provided
        url.searchParams.set("q", "funding");
      }
      if (sector) url.searchParams.set("sector", sector);
      if (series) url.searchParams.set("series", series);
      if (investor) url.searchParams.set("investor", investor);
      if (days !== undefined) url.searchParams.set("days", String(days));
      if (limit !== undefined) url.searchParams.set("limit", String(limit));

      try {
        const response = await fetch(url.toString(), {
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });

        if (!response.ok) {
          return jsonResult({ error: `Funding search failed with status ${response.status}` });
        }

        const data = await response.json();
        const results = Array.isArray(data) ? data : [];

        if (results.length === 0) {
          return jsonResult({ message: "No funding records found matching your criteria" });
        }

        return jsonResult(results);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return jsonResult({ error: `Funding search failed: ${message}` });
      }
    },
  };
}
