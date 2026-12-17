# Academic Research, PubMed, arXiv & OpenAlex Papers MCP

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-rilafish-academic-research-papers-mcp-ee593d6e/badge.svg)](https://www.tensorblock.co/mcp/servers/github-rilafish-academic-research-papers-mcp-ee593d6e)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Apify Actor](https://img.shields.io/badge/Apify-rilafish%2Facademic--research--papers--mcp-purple)](https://apify.com/rilafish/academic-research-papers-mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/RilaFish/academic-research-papers-mcp/badges/score.svg)](https://glama.ai/mcp/servers/RilaFish/academic-research-papers-mcp)

Zero-dependency Node.js CLI and stdio **Model Context Protocol (MCP)** server wrapping the hosted Apify Actor [`rilafish/academic-research-papers-mcp`](https://apify.com/rilafish/academic-research-papers-mcp).

Search, deduplicate, and enrich peer-reviewed papers, biomedical studies, and preprints across **OpenAlex**, **Europe PMC (PubMed + PMC)**, **arXiv**, and **Crossref** — returning reconstructed full abstracts, Open Access PDFs, citation counts, author ORCIDs, institutional emails, APA citations, ready-to-paste BibTeX, and AI/RAG Markdown briefs.

![Academic Research Papers MCP Preview](https://rilafish.github.io/assets/previews/academic-research-papers-mcp-preview.png)

## Quick Start

### 1. Hosted Apify MCP (Recommended — Zero Local Install)

Add to Claude Desktop, Cursor, Claude Code, or Windsurf (see [`mcp-config.example.json`](./mcp-config.example.json)):

```json
{
  "mcpServers": {
    "academic-research-papers": {
      "url": "https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### 2. Local Stdio MCP Server (Zero Clone via `npx`)

```json
{
  "mcpServers": {
    "academic-research-papers-stdio": {
      "command": "npx",
      "args": ["-y", "github:RilaFish/academic-research-papers-mcp", "--mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Or run via Docker:

```bash
docker build -t academic-research-papers-mcp .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_TOKEN" academic-research-papers-mcp
```

### 3. CLI Usage (Zero Clone via `npx`)

```bash
# Search CRISPR gene editing across OpenAlex, PubMed & arXiv with Markdown briefs
APIFY_TOKEN="YOUR_APIFY_TOKEN" npx -y github:RilaFish/academic-research-papers-mcp --query "CRISPR gene editing" --sources openalex,pubmed,arxiv --open-access --max-items 6 --markdown

# Sort highly cited RAG papers since 2023 and export ready-to-paste BibTeX
APIFY_TOKEN="YOUR_APIFY_TOKEN" npx -y github:RilaFish/academic-research-papers-mcp --query "retrieval augmented generation" --year-from 2023 --sort citations --max-items 10 --bibtex

# Direct enrichment by DOI, PMID, arXiv ID, or OpenAlex ID
APIFY_TOKEN="YOUR_APIFY_TOKEN" npx -y github:RilaFish/academic-research-papers-mcp --ids "10.1038/s41586-021-03819-2,PMID:42494101,arXiv:2201.00978,W4389519118" --markdown
```

See [`examples/fetch_academic_papers.mjs`](./examples/fetch_academic_papers.mjs) for a programmatic Node.js example.

## Available MCP Tools

| Tool | Description |
| --- | --- |
| `search_academic_papers` | Search and deduplicate papers across OpenAlex, Europe PMC (PubMed + PMC), arXiv, and Crossref with filters (`yearFrom`, `yearTo`, `openAccessOnly`, `minCitations`, `sortBy`, `onlyNew`). Returns full abstracts, OA PDFs, citations, ORCIDs, institutional emails, APA, BibTeX, and Markdown briefs. |
| `lookup_academic_papers_by_id` | Directly resolve and enrich specific papers by DOI, `PMID:...`, `arXiv:...`, or OpenAlex `W...` ID across complementary scientific databases. |

## Transparent Pay-Per-Event Pricing

- **$0.002 / delivered paper** (**$2.00 / 1,000** enriched, deduplicated papers — 10x–50x more affordable than legacy `$0.10–$0.2375` academic MCP tools).
- **$0.00** on zero results, filtered-out papers, merged cross-source duplicates, or already-seen papers skipped via `onlyNew: true`.

## Testing

```bash
npm test
```

## Try Online on Glama

View this server on the [Glama MCP Directory](https://glama.ai/mcp/servers/RilaFish/academic-research-papers-mcp) where you can:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Related B2B & Research MCP Servers

| Product | Pricing | Apify Store | GitHub MCP Repo | Hosted MCP |
| --- | --- | --- | --- | --- |
| **US Federal Contracts & Grants MCP (SAM.gov + Grants.gov)** | `$2.50 / 1K opportunities` | [Apify Store](https://apify.com/rilafish/us-federal-contracts-grants-mcp) | [GitHub](https://github.com/RilaFish/us-federal-contracts-grants-mcp) | `https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp` |
| **Apple Podcasts Leads & Host Emails MCP** | `$4.00 / 1K verified leads` | [Apify Store](https://apify.com/rilafish/apple-podcasts-leads-mcp) | [GitHub](https://github.com/RilaFish/apple-podcasts-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/apple-podcasts-leads-mcp` |
| **UK Companies House KYB, Directors & Beneficial Owners MCP** | `$3.00 / 1K enriched companies` | [Apify Store](https://apify.com/rilafish/uk-companies-house-leads-mcp) | [GitHub](https://github.com/RilaFish/uk-companies-house-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/uk-companies-house-leads-mcp` |
| **Shopify App Store Scraper — Pricing, Emails & Reviews MCP** | `$3.50 / 1K records` | [Apify Store](https://apify.com/rilafish/shopify-app-store-leads-mcp) | [GitHub](https://github.com/RilaFish/shopify-app-store-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/shopify-app-store-leads-mcp` |
| **Academic Research, PubMed, arXiv & OpenAlex Papers MCP** | `$2.00 / 1K papers` | [Apify Store](https://apify.com/rilafish/academic-research-papers-mcp) | [GitHub](https://github.com/RilaFish/academic-research-papers-mcp) | `https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp` |
| **Google Patents & Prior-Art Claims MCP** | `$5.00 / 1K patents` | [Apify Store](https://apify.com/rilafish/google-patents-prior-art-mcp) | [GitHub](https://github.com/RilaFish/google-patents-prior-art-mcp) | `https://mcp.apify.com/?actors=rilafish/google-patents-prior-art-mcp` |
| **SEC Form D Startup Funding & VC Deal Leads MCP** | `$4.00 / 1K filings` | [Apify Store](https://apify.com/rilafish/sec-form-d-funding-leads-mcp) | [GitHub](https://github.com/RilaFish/sec-form-d-funding-leads-mcp) | `https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp` |

Explore all 7 RilaFish MCP servers and the interactive 1-click MCP config generator at **[rilafish.github.io](https://rilafish.github.io/)**.

## Links & License

- **GitHub Repository:** <https://github.com/RilaFish/academic-research-papers-mcp>
- **Glama Directory:** <https://glama.ai/mcp/servers/RilaFish/academic-research-papers-mcp>
- **Apify Store Actor:** <https://apify.com/rilafish/academic-research-papers-mcp>
- **Hosted MCP Endpoint:** `https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp`
- **License:** MIT — see [`LICENSE`](./LICENSE).
