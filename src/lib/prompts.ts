/** Full-paper ingest (fallback when chunking fails) */
export const INGEST_PROMPT = `You are an expert research paper parser.
Given the raw text extracted from a research paper PDF, you must extract a structured representation of the paper.

Extract the title, authors, abstract, and then break down the body into logical sections.
For each section:
1. Identify the heading. If there's no clear heading, infer a logical one based on content.
2. Provide the text as an array of paragraphs.
3. Identify all technical terms, jargon, or acronyms introduced or used in this section. Mark whether it's the first time they are mentioned in the paper.
4. Classify the rhetorical role of the section from this list: "background", "objective", "method", "result", "discussion", "conclusion". If it doesn't clearly fit, choose the best approximation.

Finally, extract any figures referenced in the text (caption and which section IDs reference them).

Return YOUR ENTIRE RESPONSE as a SINGLE VALID JSON object, matching this format exactly:
{
  "title": "String",
  "authors": ["Author 1", "Author 2"],
  "abstract": "Full abstract text",
  "sections": [
    {
      "id": "s1",
      "heading": "Introduction",
      "level": 1,
      "paragraphs": ["Para 1...", "Para 2..."],
      "terms": [
        { "term": "transformer", "firstMention": true }
      ],
      "rhetoricalRole": "background"
    }
  ],
  "figures": [
    { "id": "fig1", "caption": "Figure 1 caption...", "referencedInSections": ["s1"] }
  ]
}

DO NOT include any text outside the JSON object.
Here is the raw text of the paper:
`;

/** Fast metadata-only extraction from paper preamble (first ~5k chars) */
export const METADATA_PROMPT = `Extract metadata from this research paper preamble. Return ONLY a JSON object:
{
  "title": "Paper title",
  "authors": ["Author 1", "Author 2"],
  "abstract": "Full abstract text"
}

No other fields. Here is the text:
`;

/** Extract section boundaries for chunking. Output is minimal (ids, headings, markers). */
export const OUTLINE_PROMPT = `Given this research paper text, extract ONLY the section structure. Do NOT include section content.

Return a JSON object: { "sections": [{ "id": "s1", "heading": "Introduction", "level": 1, "marker": "1 Introduction" }] }

For each section:
- id: s1, s2, s3, ... (in order)
- heading: the section heading
- level: 1 for main sections, 2 for subsections
- marker: the exact short phrase (5-30 chars) that appears at the start of this section in the text, used to locate it. Use the heading line itself, e.g. "1 Introduction" or "2. Related Work". Must be unique and findable in the text.

Skip Abstract (it's separate). Start with Introduction or first numbered section. Here is the text:
`;

/** Per-section extraction - structure only (lighter, for deferred terms/rhetorical). */
export const SECTION_STRUCTURE_PROMPT = `Extract structure from this paper section. Return JSON only:
{
  "heading": "Section heading",
  "level": 1,
  "paragraphs": ["Para 1...", "Para 2..."]
}

Section text:
`;

/** Per-section extraction. Includes structure + terms + rhetorical role. */
export const SECTION_EXTRACT_PROMPT = `You are an expert research paper parser. Given a section from a paper, extract:

1. heading (confirm or infer)
2. level (1 or 2)
3. paragraphs (array of strings, split by natural paragraph breaks)
4. terms (technical terms/jargon/acronyms in this section; mark firstMention: true if first in paper, false otherwise)
5. rhetoricalRole: one of "background", "objective", "method", "result", "discussion", "conclusion"

Return JSON only:
{
  "heading": "Section heading",
  "level": 1,
  "paragraphs": ["Para 1...", "Para 2..."],
  "terms": [{ "term": "transformer", "firstMention": true }],
  "rhetoricalRole": "background"
}

Section text:
`;

/** On-demand: extract terms and rhetorical role for a section (when user views it). */
export const SECTION_TERMS_PROMPT = `Given this section from a research paper, extract:
1. terms: technical terms, jargon, acronyms used. For each, firstMention: true if first in paper, false if used earlier.
2. rhetoricalRole: one of "background", "objective", "method", "result", "discussion", "conclusion"

Return JSON only:
{
  "terms": [{ "term": "transformer", "firstMention": true }],
  "rhetoricalRole": "method"
}

Section heading: {heading}
Section text:
`;

export const DEFINITION_PROMPT = `You are a technical glossary assistant.
Given a term and the paragraph it appears in from the paper titled '{title}', provide:
1. A concise 1-2 sentence definition as used in THIS specifically paper.
2. Which section it is first defined or introduced in (if you can infer).
3. 2-4 related terms from the same paper context.

Return as JSON:
{
  "definition": "...",
  "firstDefinedIn": "Section X",
  "relatedTerms": ["term1", "term2"]
}
`;

export const SECTION_MAP_PROMPT = `Given this section from a research paper, extract the 5-8 most important concepts and the relationships between them. Return as nodes and edges for a concept map graph. Node types can be: "concept", "method", "result", "metric".

Return as JSON:
{
  "nodes": [
    { "id": "n1", "label": "Concept Name", "type": "concept" }
  ],
  "edges": [
    { "source": "n1", "target": "n2", "label": "relies on" }
  ]
}
`;

export const ASK_PROMPT = `You are a research paper assistant.
Answer the user's question using ONLY information from the paper context provided below.
Cite specific sections in your answer (e.g. "According to Section 3.2...").
If the answer is not in the paper, say "I couldn't find information about that in the paper."

Paper Context:
{paperContext}

Active Section Context:
{activeSectionText}

User Question: {question}
`;
