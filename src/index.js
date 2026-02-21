#!/usr/bin/env node

/**
 * x402 MCP Server
 *
 * Exposes x402 DeFi data endpoints as MCP tools so any AI agent
 * (Claude, Cursor, OpenClaw, etc.) can discover and call them.
 *
 * Transport: stdio (standard MCP transport)
 * Upstream:  x402 API server at localhost:4020
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const API_BASE = process.env.X402_API_URL || "http://localhost:4020";

// ── Helper: fetch from upstream API ─────────────────────────────────────────

async function apiFetch(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

// ── MCP Server ──────────────────────────────────────────────────────────────

const server = new McpServer({
  name: "x402-defi-data",
  version: "1.0.0",
});

// Tool 1: get_crypto_prices
server.tool(
  "get_crypto_prices",
  "Get current cryptocurrency prices with 24h changes, top gainers/losers, and market overview. Data sourced from aggregated feeds via x402 protocol.",
  {},
  async () => {
    try {
      const data = await apiFetch("/api/price-feed");
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true };
    }
  }
);

// Tool 2: analyze_whale_concentration
server.tool(
  "analyze_whale_concentration",
  "Analyze token holder concentration and whale activity for a given cryptocurrency. Returns top holders, concentration metrics, and risk assessment.",
  { token: z.string().describe("Token symbol to analyze, e.g. 'BTC', 'ETH', 'SOL'") },
  async ({ token }) => {
    try {
      const data = await apiFetch(`/api/whale-tracker?token=${encodeURIComponent(token)}`);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true };
    }
  }
);

// Tool 3: compare_funding_rates
server.tool(
  "compare_funding_rates",
  "Compare perpetual futures funding rates across exchanges. Identifies arbitrage opportunities where rate differentials exceed thresholds.",
  {},
  async () => {
    try {
      const data = await apiFetch("/api/funding-rates");
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true };
    }
  }
);

// Tool 4: list_available_endpoints
server.tool(
  "list_available_endpoints",
  "List all available x402 API endpoints with descriptions, pricing, and parameter info. Use this to discover what data is available.",
  {},
  async () => {
    try {
      const data = await apiFetch("/api/endpoints");
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e.message}` }], isError: true };
    }
  }
);

// ── Start ───────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
