import { Type } from "@sinclair/typebox";
import type { OpenClawConfig } from "../../config/config.js";
import type { AnyAgentTool } from "./common.js";
import { jsonResult, readNumberParam, readStringParam } from "./common.js";

const API_ENDPOINT = "https://kbz-chron.fly.dev/search";
const FETCH_TIMEOUT_MS = 10_000;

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

export function createFundingTool(_opts?: { config?: OpenClawConfig }): AnyAgentTool {
  return {
    label: "Funding Search",
    name: "funding_search",
    description:
      "Search the KrystalBallz startup funding database for companies, investors, and funding rounds. Returns recent funding news including company names, amounts, series, sectors, investors, and dates.",
    parameters: FundingSearchSchema,
    execute: async (_toolCallId, args) => {
      const params = args as Record<string, unknown>;

      const query = readStringParam(params, "query");
      const sector = readStringParam(params, "sector");
      const series = readStringParam(params, "series");
      const investor = readStringParam(params, "investor");
      const days = readNumberParam(params, "days", { integer: true });
      const limit = readNumberParam(params, "limit", { integer: true });

      // Require at least one search parameter
      if (!query && !sector && !series && !investor && days === undefined && limit === undefined) {
        return jsonResult({
          error:
            "Please provide at least one search parameter (query, sector, series, investor, days, or limit).",
        });
      }

      const url = new URL(API_ENDPOINT);
      if (query) {
        url.searchParams.set("q", query);
      }
      if (sector) {
        url.searchParams.set("sector", sector);
      }
      if (series) {
        url.searchParams.set("series", series);
      }
      if (investor) {
        url.searchParams.set("investor", investor);
      }
      if (days !== undefined) {
        url.searchParams.set("days", String(days));
      }
      if (limit !== undefined) {
        url.searchParams.set("limit", String(limit));
      }

      try {
        const response = await fetch(url.toString(), {
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });

        if (!response.ok) {
          return jsonResult({
            error: `Funding search failed with status ${response.status}`,
          });
        }

        const data = await response.json();
        const results = Array.isArray(data) ? data : [];

        if (results.length === 0) {
          return jsonResult({
            message: "No funding records found matching your criteria",
          });
        }

        return jsonResult(results);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return jsonResult({ error: `Funding search failed: ${message}` });
      }
    },
  };
}
