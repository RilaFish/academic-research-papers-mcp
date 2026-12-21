import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    parseCliArgs,
    handleJsonRpcMessage,
    TOOL_DEFINITIONS,
    SERVER_NAME,
} from '../bin/cli.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('parseCliArgs parses search, direct IDs, filters, and output flags', () => {
    const opts = parseCliArgs([
        '--query',
        'CRISPR gene editing',
        '--sources',
        'openalex,pubmed,arxiv',
        '--year-from',
        '2022',
        '--year-to',
        '2026',
        '--open-access',
        '--min-citations',
        '10',
        '--sort',
        'citations',
        '--max-items',
        '8',
        '--only-new',
        '--state-store-name',
        'crispr-watch',
        '--markdown',
    ]);

    assert.equal(opts.markdown, true);
    assert.equal(opts.input.query, 'CRISPR gene editing');
    assert.deepEqual(opts.input.sources, ['openalex', 'pubmed', 'arxiv']);
    assert.equal(opts.input.yearFrom, 2022);
    assert.equal(opts.input.yearTo, 2026);
    assert.equal(opts.input.openAccessOnly, true);
    assert.equal(opts.input.minCitations, 10);
    assert.equal(opts.input.sortBy, 'citations');
    assert.equal(opts.input.maxItems, 8);
    assert.equal(opts.input.onlyNew, true);
    assert.equal(opts.input.stateStoreName, 'crispr-watch');

    const legacyOpts = parseCliArgs(['--state-key', 'legacy-watch']);
    assert.equal(legacyOpts.input.stateStoreName, 'legacy-watch');

    const idOpts = parseCliArgs(['--ids', '10.1038/s41586-021-03819-2,arXiv:2201.00978', '--bibtex']);
    assert.equal(idOpts.bibtex, true);
    assert.deepEqual(idOpts.input.doisOrIds, ['10.1038/s41586-021-03819-2', 'arXiv:2201.00978']);
});

test('MCP JSON-RPC initialize, ping, and tools/list follow protocol spec', async () => {
    const initRes = await handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2024-11-05' },
    });
    assert.equal(initRes.result.serverInfo.name, SERVER_NAME);

    const pingRes = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 2, method: 'ping' });
    assert.deepEqual(pingRes.result, {});

    const listRes = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
    assert.equal(listRes.result.tools.length, TOOL_DEFINITIONS.length);
    assert.deepEqual(
        listRes.result.tools.map((t) => t.name),
        ['search_academic_papers', 'lookup_academic_papers_by_id'],
    );
});

test('MCP tools/call invokes hosted Actor cleanly and formats markdown + structuredContent', async () => {
    let capturedInput = null;
    const mockRun = async (input) => {
        capturedInput = input;
        return [
            {
                paperId: '10.1038/s41586-021-03819-2',
                title: 'Highly accurate protein structure prediction with AlphaFold',
                markdownBrief: '### Highly accurate protein structure prediction with AlphaFold (2021)',
            },
        ];
    };

    const res = await handleJsonRpcMessage(
        {
            jsonrpc: '2.0',
            id: 4,
            method: 'tools/call',
            params: {
                name: 'lookup_academic_papers_by_id',
                arguments: {
                    doisOrIds: ['10.1038/s41586-021-03819-2'],
                    maxItems: 5,
                },
            },
        },
        { runApifyActorImpl: mockRun },
    );

    assert.deepEqual(capturedInput.doisOrIds, ['10.1038/s41586-021-03819-2']);
    assert.equal(res.result.structuredContent.count, 1);
    assert.match(res.result.content[0].text, /AlphaFold/);
});

test('server.json and glama.json satisfy Official MCP Registry & Glama requirements', () => {
    const serverJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'server.json'), 'utf8'));
    const glamaJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'glama.json'), 'utf8'));

    assert.equal(serverJson.name, 'io.github.RilaFish/academic-research-papers-mcp');
    assert.ok(serverJson.description.length <= 100, `description too long: ${serverJson.description.length}`);
    assert.equal(serverJson.websiteUrl, 'https://apify.com/rilafish/academic-research-papers-mcp');
    assert.equal(serverJson.packages, undefined);
    assert.equal(serverJson.remotes.length, 1);
    assert.equal(serverJson.remotes[0].type, 'streamable-http');
    assert.equal(
        serverJson.remotes[0].url,
        'https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp',
    );
    assert.deepEqual(glamaJson.maintainers, ['RilaFish']);
});
