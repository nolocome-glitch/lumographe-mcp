#!/usr/bin/env node
/**
 * Lumographe DMX512 & Lighting Plot — Open-Source MCP Stdio Server & Remote Bridge.
 * Zero external runtime dependencies (Node.js >= 20 ESM).
 * Docs: https://lumographe.com/mcp/
 */
import readline from "node:readline";

function safeHttpsUrl(raw, fallback) {
  try {
    const u = new URL(raw || fallback);
    if (u.protocol !== "https:") throw new Error("Only https:// endpoints are allowed");
    return u.toString();
  } catch {
    return fallback;
  }
}

const SERVER_INFO = { name: "lumographe-mcp", version: "1.0.0" };
const REMOTE_MCP_URL = safeHttpsUrl(process.env.LUMOGRAPHE_MCP_URL, "https://mcp.lumographe.com/mcp");

const TOOLS = [
  {
    name: "lumographe_server_info",
    description:
      "Fetch the public Lumographe MCP server manifest, supported endpoints, and documentation links from lumographe.com.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "dmx_address_calculator",
    description:
      "Calculate sequential DMX512 start/end addresses, universe rollover, and 9-bit DIP switch binary settings for cinema or stage fixtures.",
    inputSchema: {
      type: "object",
      properties: {
        start_address: { type: "integer", minimum: 1, maximum: 512, description: "Starting DMX channel (1-512)." },
        footprint: { type: "integer", minimum: 1, maximum: 512, description: "DMX channel footprint per fixture." },
        count: { type: "integer", minimum: 1, maximum: 256, default: 1, description: "Number of fixtures to patch." },
        universe: { type: "integer", minimum: 1, maximum: 63999, default: 1, description: "Starting universe number (1-based)." },
      },
      required: ["start_address", "footprint"],
      additionalProperties: false,
    },
  },
  {
    name: "artnet_sacn_convert",
    description:
      "Convert between Art-Net (Net/Sub-Net/Universe, 0-based) and sACN / E1.31 (1-based Universe 1-63999) with its IPv4 multicast address.",
    inputSchema: {
      type: "object",
      properties: {
        sacn_universe: { type: "integer", minimum: 1, maximum: 32768, description: "1-based sACN universe (provide this OR Art-Net fields)." },
        artnet_net: { type: "integer", minimum: 0, maximum: 127, description: "Art-Net Net (0-127)." },
        artnet_subnet: { type: "integer", minimum: 0, maximum: 15, description: "Art-Net Sub-Net (0-15)." },
        artnet_universe: { type: "integer", minimum: 0, maximum: 15, description: "Art-Net Universe (0-15)." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "lumographe_remote_mcp",
    description:
      "Forward a tool call to the authenticated remote Lumographe Streamable HTTP MCP endpoint (requires LUMOGRAPHE_API_KEY env var).",
    inputSchema: {
      type: "object",
      properties: {
        tool_name: { type: "string", description: "Remote Lumographe MCP tool name to invoke." },
        arguments: { type: "object", description: "JSON arguments for the remote tool.", default: {} },
      },
      required: ["tool_name"],
      additionalProperties: false,
    },
  },
];

function toDip9(addr) {
  const bits = [];
  for (let i = 0; i < 9; i++) bits.push((addr >> i) & 1 ? "ON" : "OFF");
  return bits;
}

async function handleToolCall(name, args = {}) {
  if (name === "lumographe_server_info") {
    const res = await fetch("https://lumographe.com/server.json", {
      signal: AbortSignal.timeout(15000),
      headers: { "User-Agent": "lumographe-mcp/1.0.0" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching lumographe.com/server.json`);
    const data = await res.json();
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  }

  if (name === "dmx_address_calculator") {
    const start = Number(args.start_address);
    const footprint = Number(args.footprint);
    const count = Math.min(256, Math.max(1, Math.floor(Number(args.count ?? 1)) || 1));
    let universe = Number(args.universe ?? 1);
    let addr = start;
    const fixtures = [];
    for (let i = 1; i <= count; i++) {
      if (addr + footprint - 1 > 512) {
        universe += 1;
        addr = 1;
      }
      fixtures.push({
        index: i,
        universe,
        start_address: addr,
        end_address: addr + footprint - 1,
        footprint,
        dip_switches_1_to_9: toDip9(addr),
      });
      addr += footprint;
    }
    return { content: [{ type: "text", text: JSON.stringify({ fixtures }, null, 2) }] };
  }

  if (name === "artnet_sacn_convert") {
    let sacn;
    let net;
    let subnet;
    let uni;
    if (args.sacn_universe !== undefined) {
      sacn = Number(args.sacn_universe);
      const portAddr = sacn - 1;
      net = (portAddr >> 8) & 0x7f;
      subnet = (portAddr >> 4) & 0x0f;
      uni = portAddr & 0x0f;
    } else {
      net = Number(args.artnet_net ?? 0);
      subnet = Number(args.artnet_subnet ?? 0);
      uni = Number(args.artnet_universe ?? 0);
      sacn = (net << 8) + (subnet << 4) + uni + 1;
    }
    const multicastIp = `239.255.${(sacn >> 8) & 0xff}.${sacn & 0xff}`;
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              sacn_universe: sacn,
              sacn_multicast_ip: multicastIp,
              artnet_net: net,
              artnet_subnet: subnet,
              artnet_universe: uni,
              artnet_port_address: sacn - 1,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === "lumographe_remote_mcp") {
    const apiKey = process.env.LUMOGRAPHE_API_KEY;
    if (!apiKey) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: "LUMOGRAPHE_API_KEY is not set. Configure an OAuth or API token per https://lumographe.com/mcp/ to call remote Lumographe tools.",
          },
        ],
      };
    }
    const res = await fetch(REMOTE_MCP_URL, {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: args.tool_name, arguments: args.arguments || {} },
      }),
    });
    const text = await res.text();
    return {
      isError: !res.ok,
      content: [{ type: "text", text }],
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }
  const { id, method, params } = req;
  if (method === "notifications/initialized" || id === undefined) return;

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments || {});
      send({ jsonrpc: "2.0", id, result });
    } else {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
    });
  }
});
