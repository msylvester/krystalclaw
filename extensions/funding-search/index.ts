import type { AnyAgentTool, OpenClawPluginApi } from "openclaw/plugin-sdk/core";
import { createFundingTool } from "./src/funding-tool.js";

export default {
  id: "funding-search",
  name: "Funding Search",
  description:
    "Search startup funding data from the KrystalBallz database for companies, investors, and funding rounds.",
  register(api: OpenClawPluginApi) {
    api.registerTool(createFundingTool() as AnyAgentTool);
  },
};
