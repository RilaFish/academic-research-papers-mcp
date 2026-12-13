/**
 * Example: Fetch enriched academic papers across OpenAlex, Europe PMC (PubMed), and arXiv
 * via the hosted Apify Actor `rilafish/academic-research-papers-mcp`.
 *
 * Run:
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node examples/fetch_academic_papers.mjs
 */

import { runApifyActor } from '../bin/cli.mjs';

const papers = await runApifyActor({
    query: 'CRISPR gene editing',
    sources: ['openalex', 'pubmed', 'arxiv'],
    yearFrom: 2022,
    openAccessOnly: true,
    sortBy: 'citations',
    deduplicateByDoiOrTitle: true,
    maxItems: 5,
});

for (const p of papers) {
    console.log(p.markdownBrief);
    console.log('\nBibTeX:\n' + p.bibtex);
    console.log('\n---\n');
}
