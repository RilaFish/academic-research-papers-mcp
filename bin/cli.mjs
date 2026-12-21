#!/usr/bin/env node
/**
 * Academic Research, PubMed, arXiv & OpenAlex Papers CLI + Stdio MCP Server.
 *
 * Zero-dependency Node.js ESM wrapper around the hosted Apify Actor:
 * https://apify.com/rilafish/academic-research-papers-mcp
 *
 * Usage:
 *   node bin/cli.mjs --help
 *   node bin/cli.mjs --mcp
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node bin/cli.mjs --query "CRISPR gene editing" --sources openalex,pubmed,arxiv --max-items 6 --markdown
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node bin/cli.mjs --ids "10.1038/s41586-021-03819-2,arXiv:2201.00978" --markdown
 */

import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

export const SERVER_NAME = 'academic-research-papers-mcp';
export const SERVER_VERSION = '1.0.0';
export const DEFAULT_PROTOCOL_VERSION = '2024-11-05';
export const DEFAULT_ACTOR_ID = 'rilafish~academic-research-papers-mcp';
export const APIFY_BASE_URL = 'https://api.apify.com/v2';

export const TOOL_DEFINITIONS = [
    {
        name: 'search_academic_papers',
        description:
            'Search and enrich peer-reviewed papers, biomedical studies, and preprints across OpenAlex, Europe PMC (PubMed + PMC), arXiv, and Crossref. Automatically deduplicates cross-source matches and returns reconstructed full abstracts, OA PDF links, citation counts, author ORCIDs, institutional emails, APA citations, ready-to-paste BibTeX, and AI/RAG Markdown briefs.',
        inputSchema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: 'Single search query topic (e.g. "large language model agents", "CRISPR gene editing").',
                },
                searchQueries: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Multiple research queries to run in one call.',
                },
                sources: {
                    type: 'array',
                    items: {
                        type: 'string',
                        enum: ['openalex', 'pubmed', 'arxiv', 'crossref'],
                    },
                    default: ['openalex', 'pubmed', 'arxiv'],
                    description: 'Official scientific APIs to query.',
                },
                yearFrom: {
                    type: 'integer',
                    description: 'Earliest publication year inclusive (e.g. 2022).',
                },
                yearTo: {
                    type: 'integer',
                    description: 'Latest publication year inclusive (e.g. 2026).',
                },
                openAccessOnly: {
                    type: 'boolean',
                    default: false,
                    description: 'Return only Open Access papers.',
                },
                minCitations: {
                    type: 'integer',
                    default: 0,
                    minimum: 0,
                    description: 'Minimum citation count threshold.',
                },
                sortBy: {
                    type: 'string',
                    enum: ['relevance', 'citations', 'newest'],
                    default: 'relevance',
                    description: 'Result sort order.',
                },
                deduplicateByDoiOrTitle: {
                    type: 'boolean',
                    default: true,
                    description: 'Merge duplicate matches across sources into one enriched record.',
                },
                maxItems: {
                    type: 'integer',
                    default: 15,
                    minimum: 1,
                    maximum: 1000,
                    description: 'Maximum number of normalized papers to deliver.',
                },
                onlyNew: {
                    type: 'boolean',
                    default: false,
                    description: 'Skip paperIds already delivered in earlier runs using stateStoreName.',
                },
                stateStoreName: {
                    type: 'string',
                    default: 'academic-papers-seen-v1',
                    description: 'Persistent Key-Value Store deduplication state identifier when onlyNew=true.',
                },
            },
        },
    },
    {
        name: 'lookup_academic_papers_by_id',
        description:
            'Directly resolve and enrich specific papers by DOI (e.g. "10.1038/s41586-021-03819-2"), PubMed ID ("PMID:42494101"), arXiv ID ("arXiv:2201.00978" or "2401.00001"), or OpenAlex Work ID ("W4389519118"). Returns merged metadata, full abstract, OA PDF link, BibTeX, APA citation, and Markdown brief.',
        inputSchema: {
            type: 'object',
            required: ['doisOrIds'],
            properties: {
                doisOrIds: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'List of DOIs, PMIDs, arXiv IDs, or OpenAlex IDs.',
                },
                maxItems: {
                    type: 'integer',
                    default: 25,
                    minimum: 1,
                    maximum: 1000,
                    description: 'Maximum number of enriched papers to return.',
                },
            },
        },
    },
];

export function printHelp() {
    console.log(`Academic Research, PubMed, arXiv & OpenAlex Papers MCP / CLI (${SERVER_VERSION})
Hosted Apify Actor: https://apify.com/rilafish/academic-research-papers-mcp

USAGE:
  academic-research-papers-mcp --mcp                    Start stdio MCP server (JSON-RPC 2.0)
  academic-research-papers-mcp [options]                Search & enrich academic papers via Apify API

OPTIONS:
  --query <text>              Single search topic (e.g. "CRISPR gene editing")
  --queries <csv>             Comma-separated search queries
  --ids <csv>                 Direct DOIs, PMIDs, arXiv IDs, or OpenAlex IDs
  --sources <csv>             Comma-separated sources: openalex,pubmed,arxiv,crossref (default: openalex,pubmed,arxiv)
  --year-from <yyyy>          Earliest publication year inclusive
  --year-to <yyyy>            Latest publication year inclusive
  --open-access               Return Open Access papers only
  --min-citations <n>         Minimum citation count
  --sort <order>              Sort order: relevance | citations | newest (default: relevance)
  --no-dedup                  Disable cross-source deduplication
  --max-items <n>             Max papers to deliver (default: 10)
  --only-new                  Skip papers seen in earlier runs
  --state-store-name <name>   Deduplication state identifier (default: academic-papers-seen-v1)
  --markdown                  Print markdownBrief summaries instead of raw JSON
  --bibtex                    Print ready-to-paste BibTeX entries instead of raw JSON
  --help, -h                  Show this help

ENVIRONMENT:
  APIFY_TOKEN                 Required Apify API token (https://console.apify.com/settings/integrations)
  APIFY_ACTOR_ID              Optional override (default: ${DEFAULT_ACTOR_ID})
`);
}

function splitCsv(val) {
    return String(val || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
}

export function parseCliArgs(argv) {
    const opts = {
        mcp: false,
        help: false,
        markdown: false,
        bibtex: false,
        input: {
            sources: ['openalex', 'pubmed', 'arxiv'],
            sortBy: 'relevance',
            deduplicateByDoiOrTitle: true,
            maxItems: 10,
            onlyNew: false,
        },
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const next = () => {
            i += 1;
            return argv[i];
        };

        switch (arg) {
            case '--mcp':
                opts.mcp = true;
                break;
            case '--help':
            case '-h':
                opts.help = true;
                break;
            case '--markdown':
                opts.markdown = true;
                break;
            case '--bibtex':
                opts.bibtex = true;
                break;
            case '--query':
                opts.input.query = String(next() || '').trim();
                break;
            case '--queries':
                opts.input.searchQueries = splitCsv(next());
                break;
            case '--ids':
                opts.input.doisOrIds = splitCsv(next());
                break;
            case '--sources':
                opts.input.sources = splitCsv(next()).map((s) => s.toLowerCase());
                break;
            case '--year-from':
                opts.input.yearFrom = Number(next());
                break;
            case '--year-to':
                opts.input.yearTo = Number(next());
                break;
            case '--open-access':
                opts.input.openAccessOnly = true;
                break;
            case '--min-citations':
                opts.input.minCitations = Math.max(0, Number(next()) || 0);
                break;
            case '--sort': {
                const val = String(next() || 'relevance').toLowerCase();
                opts.input.sortBy = ['relevance', 'citations', 'newest'].includes(val)
                    ? val
                    : 'relevance';
                break;
            }
            case '--no-dedup':
                opts.input.deduplicateByDoiOrTitle = false;
                break;
            case '--max-items':
                opts.input.maxItems = Math.max(1, Number(next()) || 10);
                break;
            case '--only-new':
                opts.input.onlyNew = true;
                break;
            case '--state-store-name':
            case '--state-key':
                opts.input.stateStoreName = next();
                break;
            default:
                break;
        }
    }

    return opts;
}

export async function runApifyActor(actorInput, options = {}) {
    const token = options.token ?? process.env.APIFY_TOKEN;
    const actorId = options.actorId ?? process.env.APIFY_ACTOR_ID ?? DEFAULT_ACTOR_ID;
    const fetchImpl = options.fetchImpl ?? globalThis.fetch;

    if (!token) {
        throw new Error(
            'Missing APIFY_TOKEN environment variable. Get your token at https://console.apify.com/settings/integrations',
        );
    }

    const endpoint = `${APIFY_BASE_URL}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&format=json&clean=true`;
    const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(actorInput),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Apify API error (HTTP ${response.status}): ${body.slice(0, 300)}`);
    }

    return await response.json();
}

export async function handleJsonRpcMessage(message, options = {}) {
    const { id, method, params = {} } = message || {};

    if (method === 'initialize') {
        return {
            jsonrpc: '2.0',
            id,
            result: {
                protocolVersion: params.protocolVersion || DEFAULT_PROTOCOL_VERSION,
                capabilities: { tools: {} },
                serverInfo: {
                    name: SERVER_NAME,
                    version: SERVER_VERSION,
                },
            },
        };
    }

    if (method === 'notifications/initialized') {
        return null;
    }

    if (method === 'ping') {
        return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
        return {
            jsonrpc: '2.0',
            id,
            result: { tools: TOOL_DEFINITIONS },
        };
    }

    if (method === 'tools/call') {
        const toolName = params.name;
        const args = params.arguments || {};
        const invokeActor = options.runApifyActorImpl ?? runApifyActor;

        if (
            toolName !== 'search_academic_papers' &&
            toolName !== 'lookup_academic_papers_by_id'
        ) {
            return {
                jsonrpc: '2.0',
                id,
                error: { code: -32601, message: `Unknown tool: ${toolName}` },
            };
        }

        try {
            const actorInput =
                toolName === 'lookup_academic_papers_by_id'
                    ? {
                          doisOrIds: Array.isArray(args.doisOrIds) ? args.doisOrIds : [],
                          deduplicateByDoiOrTitle: true,
                          maxItems: args.maxItems || 25,
                      }
                    : {
                          ...args,
                      };

            const items = await invokeActor(actorInput, options);
            const list = Array.isArray(items) ? items : [];
            const markdownSummary = list
                .map((item) => item?.markdownBrief)
                .filter(Boolean)
                .join('\n\n---\n\n');

            return {
                jsonrpc: '2.0',
                id,
                result: {
                    content: [
                        {
                            type: 'text',
                            text: markdownSummary || JSON.stringify(list, null, 2),
                        },
                    ],
                    structuredContent: {
                        count: list.length,
                        papers: list,
                    },
                },
            };
        } catch (err) {
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    isError: true,
                    content: [{ type: 'text', text: `Error: ${err.message}` }],
                },
            };
        }
    }

    return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
    };
}

function startStdioMcpServer() {
    const rl = readline.createInterface({
        input: process.stdin,
        terminal: false,
    });

    rl.on('line', async (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let msg;
        try {
            msg = JSON.parse(trimmed);
        } catch {
            process.stdout.write(
                `${JSON.stringify({
                    jsonrpc: '2.0',
                    id: null,
                    error: { code: -32700, message: 'Parse error' },
                })}\n`,
            );
            return;
        }

        const response = await handleJsonRpcMessage(msg);
        if (response) {
            process.stdout.write(`${JSON.stringify(response)}\n`);
        }
    });
}

async function main() {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help) {
        printHelp();
        return;
    }
    if (opts.mcp) {
        startStdioMcpServer();
        return;
    }

    const items = await runApifyActor(opts.input);
    if (opts.bibtex && Array.isArray(items)) {
        for (const item of items) {
            if (item?.bibtex) {
                console.log(item.bibtex);
                console.log('');
            }
        }
    } else if (opts.markdown && Array.isArray(items)) {
        for (const item of items) {
            if (item?.markdownBrief) {
                console.log(item.markdownBrief);
                console.log('\n---\n');
            }
        }
    } else {
        console.log(JSON.stringify(items, null, 2));
    }
}

const isDirectRun =
    Boolean(process.argv[1]) &&
    import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
    main().catch((err) => {
        console.error(err.message);
        process.exit(1);
    });
}
