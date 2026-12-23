// Converts Jira Cloud Atlassian Document Format (ADF) to plain text and back.
// Plain text markers used here: "# " for headings, "- " for list items.

export interface AdfNode {
  type: string;
  text?: string;
  version?: number;
  content?: AdfNode[];
}

export interface AcceptanceCriteria {
  found: boolean;
  items: string[];
  sectionText: string;
}

function adfToText(node?: AdfNode | null): string {
  if (!node) return '';
  if (node.type === 'text') return node.text || '';
  if (node.type === 'hardBreak') return '\n';

  const children = (node.content || []).map(adfToText).join('');
  switch (node.type) {
    case 'paragraph':
    case 'codeBlock':
      return `${children}\n`;
    case 'heading':
      return `# ${children.trim()}\n`;
    case 'listItem':
      return `- ${children.trim()}\n`;
    default:
      return children;
  }
}

function textToAdf(text: string): AdfNode {
  const lines = String(text).split('\n');
  return {
    type: 'doc',
    version: 1,
    content: lines.map((line) => ({
      type: 'paragraph',
      content: line.length > 0 ? [{ type: 'text', text: line }] : []
    }))
  };
}

// Finds an "Acceptance criteria" heading (or label) and reads the bullets under it.
// The section ends at the next heading.
function parseAcceptanceCriteria(descriptionText?: string | null): AcceptanceCriteria {
  const lines = String(descriptionText || '').split('\n');
  const headingIndex = lines.findIndex((line) => /^#*\s*acceptance criteria\s*:?\s*$/i.test(line.trim()));
  if (headingIndex === -1) {
    return { found: false, items: [], sectionText: '' };
  }

  const items: string[] = [];
  const sectionLines: string[] = [];
  for (let index = headingIndex + 1; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) continue;
    if (line.startsWith('# ')) break;
    sectionLines.push(line);
    if (line.startsWith('- ')) items.push(line.slice(2).trim());
  }

  return { found: true, items, sectionText: sectionLines.join('\n') };
}

export { adfToText, textToAdf, parseAcceptanceCriteria };
