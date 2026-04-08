import os from "node:os";
import path from "node:path";
import fs from "node:fs";

export function detectPlatform() {
  const platform = os.platform(); // darwin, linux, win32
  return {
    isMac: platform === "darwin",
    isLinux: platform === "linux",
    isWindows: platform === "win32",
    platform,
  };
}

export function detectShell() {
  const shell = process.env.SHELL || "";
  if (shell.includes("zsh")) return "zsh";
  if (shell.includes("bash")) return "bash";
  if (shell.includes("fish")) return "fish";
  return "bash"; // fallback
}

export function getShellRcPath() {
  const home = os.homedir();
  const shell = detectShell();
  const candidates = {
    zsh: [".zshrc"],
    bash: [".bashrc", ".bash_profile"],
    fish: [".config/fish/config.fish"],
  };

  const files = candidates[shell] || candidates.bash;
  for (const f of files) {
    const full = path.join(home, f);
    if (fs.existsSync(full)) return full;
  }
  // zsh/bash가 없으면 기본 파일 생성 경로 반환
  return path.join(home, files[0]);
}

export function getClaudeSettingsPath() {
  return path.join(os.homedir(), ".claude", "settings.json");
}

export function getPowerShellProfilePath() {
  // Windows PowerShell 프로필 경로
  const home = os.homedir();
  const candidates = [
    path.join(home, "Documents", "PowerShell", "Microsoft.PowerShell_profile.ps1"),
    path.join(home, "Documents", "WindowsPowerShell", "Microsoft.PowerShell_profile.ps1"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return candidates[0]; // 기본
}
