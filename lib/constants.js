export const PROXY_URL = "http://192.168.55.10:4000/";
export const MAX_OUTPUT_TOKENS = "16384";
export const MAX_CONTEXT_TOKENS = "128000";

export const ENV_VARS = {
  ANTHROPIC_BASE_URL: PROXY_URL,
  ANTHROPIC_API_KEY: null,       // 사용자 입력
  ANTHROPIC_AUTH_TOKEN: null,    // API_KEY와 동일값
  CLAUDE_CODE_MAX_OUTPUT_TOKENS: MAX_OUTPUT_TOKENS,
  CLAUDE_CODE_MAX_CONTEXT_TOKENS: MAX_CONTEXT_TOKENS,
};

export const SHELL_MARKER_BEGIN = "# ── KWIC-AXDEV Claude Code 설정 (자동 생성) ──";
export const SHELL_MARKER_END = "# ── KWIC-AXDEV Claude Code 설정 끝 ──";

export const BACKUP_SUFFIX = ".kwic-axdev-backup";
