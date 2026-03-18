import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFundingTool } from "./funding-tool.js";

describe("createFundingTool", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns a tool with name funding_search", () => {
    const tool = createFundingTool();
    expect(tool.name).toBe("funding_search");
  });

  it("builds correct URL with query param", async () => {
    const mockData = [{ company_name: "Acme", funding_amount: "$10M" }];
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(JSON.stringify(mockData), { status: 200 }),
    );

    const tool = createFundingTool();
    await tool.execute("call-1", { query: "AI" });

    expect(globalThis.fetch).toHaveBeenCalledOnce();
    const calledUrl = vi.mocked(globalThis.fetch).mock.calls[0][0] as string;
    const parsed = new URL(calledUrl);
    expect(parsed.searchParams.get("q")).toBe("AI");
  });

  it("builds correct URL with multiple params (sector + series)", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(JSON.stringify([{ company_name: "Test" }]), { status: 200 }),
    );

    const tool = createFundingTool();
    await tool.execute("call-2", { sector: "healthcare", series: "Series A" });

    const calledUrl = vi.mocked(globalThis.fetch).mock.calls[0][0] as string;
    const parsed = new URL(calledUrl);
    expect(parsed.searchParams.get("sector")).toBe("healthcare");
    expect(parsed.searchParams.get("series")).toBe("Series A");
  });

  it("returns error when no params provided", async () => {
    const tool = createFundingTool();
    const result = await tool.execute("call-3", {});

    const entry = result.content[0];
    expect(entry.type).toBe("text");
    expect("text" in entry && entry.text).toContain("at least one search parameter");
  });

  it("handles fetch failure gracefully", async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error("Network error"));

    const tool = createFundingTool();
    const result = await tool.execute("call-4", { query: "test" });

    const entry = result.content[0];
    expect(entry.type).toBe("text");
    expect("text" in entry && entry.text).toContain("Network error");
  });

  it("handles empty results array", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      new Response(JSON.stringify([]), { status: 200 }),
    );

    const tool = createFundingTool();
    const result = await tool.execute("call-5", { query: "nonexistent" });

    const entry = result.content[0];
    expect(entry.type).toBe("text");
    expect("text" in entry && entry.text).toContain("No funding records found");
  });
});
