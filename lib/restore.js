import fs from "node:fs";
import {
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

function restoreFromBackup(filePath) {
  const backupPath = filePath + BACKUP_SUFFIX;
  if (fs.existsSync(backupPath)) {
    fs.copyFileSync(backupPath, filePath);
    fs.unlinkSync(backupPath);
    return { method: "backup", path: filePath };
  }
  return null;
}

function removeMarkerBlock(filePath) {
  if (!fs.existsSync(filePath)) return null;

  const content = fs.readFileSync(filePath, "utf-8");
  const beginIdx = content.indexOf(SHELL_MARKER_BEGIN);
  const endIdx = content.indexOf(SHELL_MARKER_END);

  if (beginIdx === -1 || endIdx === -1) return null;

  const cleaned =
    content.slice(0, beginIdx).trimEnd() +
    "\n" +
    content.slice(endIdx + SHELL_MARKER_END.length).trimStart();

  fs.writeFileSync(filePath, cleaned, "utf-8");
  return { method: "marker-remove", path: filePath };
}

function restoreClaudeSettings() {
  const settingsPath = getClaudeSettingsPath();

  // 백업 복원 시도
  const backupResult = restoreFromBackup(settingsPath);
  if (backupResult) return backupResult;

  // 백업이 없으면 env 블록만 제거
  if (!fs.existsSync(settingsPath)) return null;

  try {
    const settings = JSON.parse(fs.readFileSync(settingsPath, "utf-8"));
    if (settings.env) {
      const keysToRemove = [
        "ANTHROPIC_BASE_URL",
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_AUTH_TOKEN",
        "CLAUDE_CODE_MAX_OUTPUT_TOKENS",
        "CLAUDE_CODE_MAX_CONTEXT_TOKENS",
      ];
      for (const k of keysToRemove) {
        delete settings.env[k];
      }
      if (Object.keys(settings.env).length === 0) {
        delete settings.env;
      }
      fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + "\n", "utf-8");
      return { method: "env-remove", path: settingsPath };
    }
  } catch {
    // 파싱 실패 시 무시
  }

  return null;
}

export function runRestore() {
  const { isWindows } = detectPlatform();
  const results = [];

  // 1. ~/.claude/settings.json
  const settingsResult = restoreClaudeSettings();
  if (settingsResult) results.push({ type: "claude-settings", ...settingsResult });

  if (isWindows) {
    // PowerShell 프로필
    const psPath = getPowerShellProfilePath();
    const psBackup = restoreFromBackup(psPath);
    if (psBackup) {
      results.push({ type: "powershell-profile", ...psBackup });
    } else {
      const psMarker = removeMarkerBlock(psPath);
      if (psMarker) results.push({ type: "powershell-profile", ...psMarker });
    }
  } else {
    // 쉘 RC 파일
    const rcPath = getShellRcPath();
    const rcBackup = restoreFromBackup(rcPath);
    if (rcBackup) {
      results.push({ type: "shell-rc", ...rcBackup });
    } else {
      const rcMarker = removeMarkerBlock(rcPath);
      if (rcMarker) results.push({ type: "shell-rc", ...rcMarker });
    }
  }

  return results;
}
