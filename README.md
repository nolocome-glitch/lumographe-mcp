# Lumographe DMX MCP
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-nolocome-glitch-lumographe-mcp-0789be64/badge.svg)](https://www.tensorblock.co/mcp/servers/github-nolocome-glitch-lumographe-mcp-0789be64)


Official Model Context Protocol (MCP) & DMX API documentation for **[Lumographe](https://lumographe.com/)** — the offline-first 2D/3D lighting plot and live DMX512 console for film, TV, and live sets on macOS, Windows, iPadOS, iOS, and Android.

## Streamable HTTP Endpoint & OAuth 2.1

- **MCP Endpoint (Streamable HTTP)**: `https://mcp.lumographe.com/mcp`
- **Authentication**: OAuth 2.1 with RFC 9728 Protected Resource Metadata (`https://lumographe.com/.well-known/oauth-protected-resource`)
- **Official MCP Registry Manifest**: [`https://lumographe.com/server.json`](https://lumographe.com/server.json) (`com.lumographe/mcp`)
- **OpenAPI 3.1 Specification**: [`https://lumographe.com/openapi.json`](https://lumographe.com/openapi.json)

### Scoped Permissions & Safety Tiers

Every AI agent requests least-privilege scopes, and every lighting mutation supports instant 1-step undo inside Lumographe:

| Scope | Safety Tier | Capabilities |
| --- | --- | --- |
| `dmx:read` | Read-only | Inspect active show, 2D/3D plot fixtures, DMX patch addresses, universes, scenes, and fixture catalog (10,000+ fixtures). |
| `plot:design` | Design | Add/move fixtures on the 2D/3D plot, auto-patch DMX addresses, place truss/walls/cameras, and prepare offline cues without live DMX output. |
| `dmx:control` | Live Control | Recall scenes, set fixture intensities/CCT/colors, trigger sequences, and drive live Art-Net / sACN / CRMX output with explicit user consent. |

## Quick Start

### Claude Code

```bash
claude mcp add --transport http lumographe https://mcp.lumographe.com/mcp
```

### `mcp.json` (Cursor, VS Code, and MCP-compatible clients)

```json
{
  "mcpServers": {
    "lumographe": {
      "url": "https://mcp.lumographe.com/mcp"
    }
  }
}
```

### Claude.ai / ChatGPT

Add `https://mcp.lumographe.com/mcp` under **Settings → Connectors** and sign in via OAuth 2.1.

## What You Can Automate via MCP & Local API

- **Patch & inspect fixtures** across Art-Net 4, sACN (E1.31), and wireless DMX (CRMX) universes
- **Control live lighting parameters** (dimmer, CCT, +/- green, HSI/RGBW, pixel mapping, cues, and scenes) from Claude, ChatGPT, Gemini, Cursor, or any MCP-compatible client
- **Work offline-first** on local set networks across macOS, Windows, iPad, iPhone, and Android

## Official Resources

- **Website (EN)**: https://lumographe.com/
- **Site (FR)**: https://lumographe.com/fr/
- **MCP Integration Guide**: https://lumographe.com/mcp/
- **AI Assistants Setup Guide**: https://lumographe.com/assistants-ia/
- **Local API Documentation**: https://lumographe.com/docs/
- **LLM & Agent Instructions**: https://lumographe.com/llms.txt
- **Free DMX512 Address & DIP Switch Calculator**: https://lumographe.com/tools/dmx-address-calculator/
- **Free Art-Net / sACN Universe & IP Converter**: https://lumographe.com/tools/artnet-sacn-converter/
- **Cinema Fixture DMX Charts** (ARRI SkyPanel, Astera Titan, Aputure, Creamsource, Nanlux): https://lumographe.com/dmx-charts/
- **Community**: https://www.reddit.com/r/Lumographe/ · https://x.com/lumographeapp

## Other Film Crew Tools by NOLO SAS

- **[Listorama](https://getlistorama.com/en/)** — Camera, lighting, and grip equipment lists with rental house PDF quote import and A4 PDF/CSV export
- **[Intermittor](https://intermittor.fr/)** — 507h counter, AEM PDF import, and ARE simulator for French film & stage crew (Annexes 8 & 10)
- **[Luminator](https://luminator.fr/)** — Free set power, Mireds/gels, photometry, and generator kVA toolbox

Built by [Côme Nolo](https://comenolo.fr/) (NOLO SAS, Paris).

## Run Locally (Stdio / Docker)

This repository includes a zero-dependency Node.js (>= 20) stdio MCP server (`src/index.js`) and `Dockerfile` that exposes public discovery/utility tools alongside an authenticated remote Streamable HTTP bridge:

```bash
# Run directly with Node.js (zero npm install required)
node src/index.js

# Or build & run with Docker
docker build -t lumographe-mcp .
docker run -i --rm lumographe-mcp
```
