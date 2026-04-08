import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  ENV_VARS,
  SHELL_MARKER_BEGIN,
  SHELL_MARKER_END,
  BACKUP_SUFFIX,
} from "./constants.js";
import {
  detectPlatform,
  getShellRcPath,
  getClaudeSettingsPath,
  getPowerShellProfilePath,
} from "./detect.js";

// ─── 유틸 ───

function backupFile(filePath) {
  if (fs.existsSync(filePath)) {
    fs.copyFileSync(filePath, filePath + BACKUP_SUFFIX);
    return true;
  }
  return false;
}

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ─── macOS / Linux: 쉘 RC 파일 ───

export function setupShellRc(apiKey) {
  const rcPath = getShellRcPath();
  ensureDir(rcPath);

  let content = "";
  if (fs.existsSync(rcPath)) {
    content = fs.readFileSync(rcPath, "utf-8");
    // 기존 설정 블록이 있으면 제거
    const beginIdx = content.indexOf(SHELL_MARKER_BEGIN);
    const endIdx = content.indexOf(SHELL_MARKER_END);
    if (beginIdx !== -1 && endIdx !== -1) {
      content =
        content.slice(0, beginIdx).trimEnd() +
        "\n" +
        content.slice(endIdx + SHELL_MARKER_END.length).trimStart();
    }
  }

  backupFile(rcPath);

  const vars = { ...ENV_VARS, ANTHROPIC_API_KEY: apiKey, ANTHROPIC_AUTH_TOKEN: apiKey };
  const block = [
    "",
    SHELL_MARKER_BEGIN,
    ...Object.entries(vars).map(([k, v]) => `export ${k}="${v}"`),
    SHELL_MARKER_END,
    "",
  ].join("\n");

  content = content.trimEnd() + "\n" + block;
  fs.writeFileSync(rcPath, content, "utf-8");

  return rcPath;
}

// ─── Windows: PowerShell 프로필 ───

export function setupPowerShellProfile(apiKey) {
  const profilePath = getPowerShellProfilePath();
  ensureDir(profilePath);

  let content = "";
  if (fs.existsSync(profilePath)) {
    content = fs.readFileSync(profilePath, "utf-8");
    const beginIdx = content.indexOf(SHELL_MARKER_BEGIN);
    const endIdx = content.indexOf(SHELL_MARKER_END);
    if (beginIdx !== -1 && endIdx !== -1) {
      content =
        content.slice(0, beginIdx).trimEnd() +
        "\n" +
        content.slice(endIdx + SHELL_MARKER_END.length).trimStart();
    }
  }

  backupFile(profilePath);

  const vars = { ...ENV_VARS, ANTHROPIC_API_KEY: apiKey, ANTHROPIC_AUTH_TOKEN: apiKey };
  const block = [
    "",
    SHELL_MARKER_BEGIN,
    ...Object.entries(vars).map(([k, v]) => `$env:${k} = "${v}"`),
    SHELL_MARKER_END,
    "",
  ].join("\n");

  content = content.trimEnd() + "\n" + block;
  fs.writeFileSync(profilePath, content, "utf-8");

  return profilePath;
}

// ─── Windows: 시스템 환경변수 (setx) ───

export function buildSetxCommands(apiKey) {
  const vars = { ...ENV_VARS, ANTHROPIC_API_KEY: apiKey, ANTHROPIC_AUTH_TOKEN: apiKey };
  return Object.entries(vars).map(([k, v]) => `setx ${k} "${v}"`);
}

export function buildSetxRemoveCommands() {
  return Object.keys(ENV_VARS).map((k) => `setx ${k} ""`);
}

// ─── ~/.claude/settings.json ───

export function setupClaudeSettings(apiKey) {
  const settingsPath = getClaudeSettingsPath();
  ensureDir(settingsPath);

  let settings = {};
  if (fs.existsSync(settingsPath)) {
    backupFile(settingsPath);
    try {
      settings = JSON.parse(fs.readFileSync(settingsPath, "utf-8"));
    } catch {
      settings = {};
    }
  }

  if (!settings.env) settings.env = {};
  settings.env.ANTHROPIC_BASE_URL = ENV_VARS.ANTHROPIC_BASE_URL;
  settings.env.ANTHROPIC_API_KEY = apiKey;
  settings.env.ANTHROPIC_AUTH_TOKEN = apiKey;
  settings.env.CLAUDE_CODE_MAX_OUTPUT_TOKENS = ENV_VARS.CLAUDE_CODE_MAX_OUTPUT_TOKENS;
  settings.env.CLAUDE_CODE_MAX_CONTEXT_TOKENS = ENV_VARS.CLAUDE_CODE_MAX_CONTEXT_TOKENS;

  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n", "utf-8");

  return settingsPath;
}

// ─── 메인 설정 ───

export function runSetup(apiKey) {
  const { isWindows } = detectPlatform();
  const results = [];

  // 1. ~/.claude/settings.json (모든 OS 공통)
  const settingsPath = setupClaudeSettings(apiKey);
  results.push({ type: "claude-settings", path: settingsPath });

  if (isWindows) {
    // 2a. PowerShell 프로필
    const psPath = setupPowerShellProfile(apiKey);
    results.push({ type: "powershell-profile", path: psPath });

    // 2b. setx 명령 안내
    const cmds = buildSetxCommands(apiKey);
    results.push({ type: "setx-commands", commands: cmds });
  } else {
    // 2. 쉘 RC 파일
    const rcPath = setupShellRc(apiKey);
    results.push({ type: "shell-rc", path: rcPath });
  }

  return results;
}
