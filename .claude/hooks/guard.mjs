// Runs before every AI tool call. Claude Code and GitHub Copilot both load it from .claude/settings.json.
//   1. Denies access to credential files.
//   2. Asks for approval before anything that is not a known read in Jira or Confluence.
// It catches mistakes. It is not a sandbox: a script that builds a path at runtime can still get past it.
import { Buffer } from 'node:buffer';
import process from 'node:process';

const SECRET_PATH =
  /(?:^|[\s'"`=:(/\\@<>*])(?:data[/\\]+credentials(?![\w-])|\.auth(?![\w-])|\.env(?!\.example(?![\w.-]))(?:\.[\w.*-]+)?(?![\w-])|secrets?\.json(?![\w-]))/i;

// Text being written may mention these paths. Only paths and commands are checked.
const TEXT_FIELDS = new Set([
  'content', 'contents', 'file_text', 'filetext', 'new_string', 'old_string', 'newstring', 'oldstring',
  'new_str', 'old_str', 'new_source', 'newcode', 'prompt', 'description', 'explanation', 'body', 'todos', 'questions'
]);

// Pointing the test run at an env file is normal use. The value is not shown to the model.
const ENV_FILE_SETTING = /(?:\$env:)?\bENV_FILE\s*=\s*(?:"[^"]*"|'[^']*'|[^\s;&|]+)/gi;

const ATLASSIAN_READ = /^(?:get|search|list|lookup|fetch|discover$|atlassianuserinfo$|atlassianhome$|executeread$)/i;
const ATLASSIAN_WRITE =
  /(?:jira|confluence).*(?:create|edit|update|delete|transition|add)|(?:create|edit|update|delete|transition|add).*(?:jira|confluence)|execute(?:write|destructive)$/i;

function decide(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: decision,
        permissionDecisionReason: reason
      }
    })
  );
}

function collectText(value, key = '') {
  if (TEXT_FIELDS.has(key.toLowerCase())) return [];
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap((item) => collectText(item, key));
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([name, item]) => collectText(item, name));
  }
  return [];
}

// A patch mixes paths and file text, so only its file header lines are checked.
function pathsInPatch(text) {
  return text.split('\n').filter((line) => /^(?:\*\*\* |--- |\+\+\+ )/.test(line));
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8').replace(/^\uFEFF/, '');
}

try {
  const event = JSON.parse(await readStdin());
  const tool = String(event.tool_name ?? event.toolName ?? '');
  let input = event.tool_input ?? event.toolArgs ?? {};
  if (typeof input === 'string') {
    try {
      input = JSON.parse(input);
    } catch {
      // Keep it as text.
    }
  }
  if (!tool) throw new Error('No tool name in the hook input.');

  const isAtlassian = /atlassian/i.test(tool);
  const action = tool.split(/__|[-/.]/).pop();
  const isPatch = /patch/i.test(tool);

  if (isAtlassian || ATLASSIAN_WRITE.test(tool)) {
    if (!ATLASSIAN_READ.test(action.replace(/^mcp_.*atlassian_/i, ''))) {
      decide('ask', `Approve this Jira or Confluence change? Tool: ${action}`);
    }
  } else {
    const texts = collectText(input).flatMap((text) => (isPatch ? pathsInPatch(text) : [text]));

    if (texts.some((text) => SECRET_PATH.test(text.replace(ENV_FILE_SETTING, '')))) {
      decide('deny', 'Blocked: this touches a credentials or secrets file. Ask the user to handle it themselves.');
    } else if (texts.some((text) => /JIRA_SYNC['"]?\s*[=,:]\s*['"]?true/i.test(text))) {
      decide('ask', 'JIRA_SYNC=true posts comments to Jira. Approve?');
    }
  }
} catch (error) {
  // If the input cannot be checked, block the call.
  process.stderr.write(`The guard hook could not check this action, so it was blocked: ${error.message}\n`);
  process.exitCode = 2;
}
