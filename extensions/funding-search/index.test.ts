import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import plugin from "./index.js";

describe("funding-search plugin", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function createMockApi() {
    return {
      id: "funding-search",
      name: "Funding Search",
      description: "test",
      source: "test" as const,
      config: {},
      runtime: {} as never,
      logger: { info() {}, warn() {}, error() {} },
      registerTool: vi.fn(),
      registerHook() {},
      registerHttpRoute() {},
      registerChannel() {},
      registerGatewayMethod() {},
      registerCli() {},
      registerService() {},
      registerProvider() {},
      registerCommand() {},
      registerContextEngine() {},
      resolvePath(input: string) {
        return input;
      },
      on: vi.fn(),
    };
  }

  it("has plugin id 'funding-search'", () => {
    expect(plugin.id).toBe("funding-search");
  });

  it("has a register function", () => {
    expect(typeof plugin.register).toBe("function");
  });

  it("registers exactly one tool via api.registerTool", () => {
    const api = createMockApi();
    plugin.register(api as never);
    expect(api.registerTool).toHaveBeenCalledTimes(1);
  });

  it("registers a tool named 'funding_search'", () => {
    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as { name: string };
    expect(tool.name).toBe("funding_search");
  });

  it("registered tool has a description and parameters", () => {
    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as {
      description: string;
      parameters: unknown;
    };
    expect(typeof tool.description).toBe("string");
    expect(tool.description.length).toBeGreaterThan(0);
    expect(tool.parameters).toBeDefined();
  });

  it("execute with query param fetches URL containing q=AI", async () => {
    const mockResponse = {
      ok: true,
      json: async () => [{ company_name: "TestCo", funding_amount: "$10M" }],
    };
    vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as Response);

    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as {
      execute: (id: string, args: Record<string, unknown>) => Promise<unknown>;
    };

    await tool.execute("call-1", { query: "AI" });

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const fetchedUrl = vi.mocked(globalThis.fetch).mock.calls[0]?.[0] as string;
    expect(fetchedUrl).toContain("q=AI");
  });

  it("execute with multiple params builds URL with both query params", async () => {
    const mockResponse = {
      ok: true,
      json: async () => [],
    };
    vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as Response);

    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as {
      execute: (id: string, args: Record<string, unknown>) => Promise<unknown>;
    };

    await tool.execute("call-2", { sector: "healthcare", series: "Series A" });

    const fetchedUrl = vi.mocked(globalThis.fetch).mock.calls[0]?.[0] as string;
    expect(fetchedUrl).toContain("sector=healthcare");
    expect(fetchedUrl).toContain("series=Series+A");
  });

  it("execute with no params returns error result", async () => {
    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as {
      execute: (
        id: string,
        args: Record<string, unknown>,
      ) => Promise<{
        content: Array<{ type: string; text: string }>;
      }>;
    };

    const result = await tool.execute("call-3", {});
    const text = result.content[0]?.text ?? "";
    expect(text).toContain("at least one search parameter");
  });

  it("execute handles fetch failure gracefully", async () => {
    vi.mocked(globalThis.fetch).mockRejectedValue(new Error("network error"));

    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as {
      execute: (
        id: string,
        args: Record<string, unknown>,
      ) => Promise<{
        content: Array<{ type: string; text: string }>;
      }>;
    };

    const result = await tool.execute("call-4", { query: "test" });
    const text = result.content[0]?.text ?? "";
    expect(text).toContain("network error");
  });

  it("execute handles empty results array", async () => {
    const mockResponse = {
      ok: true,
      json: async () => [],
    };
    vi.mocked(globalThis.fetch).mockResolvedValue(mockResponse as Response);

    const api = createMockApi();
    plugin.register(api as never);
    const tool = api.registerTool.mock.calls[0]?.[0] as {
      execute: (
        id: string,
        args: Record<string, unknown>,
      ) => Promise<{
        content: Array<{ type: string; text: string }>;
      }>;
    };

    const result = await tool.execute("call-5", { query: "nonexistent" });
    const text = result.content[0]?.text ?? "";
    expect(text).toContain("No funding records found");
  });
});
