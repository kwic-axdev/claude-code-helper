#!/usr/bin/env node

import readline from "node:readline";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectPlatform, detectShell, getShellRcPath } from "../lib/detect.js";
import { runSetup } from "../lib/setup.js";
import { runRestore } from "../lib/restore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf-8"));

// ─── 색상 ───

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
};

function print(msg = "") {
  console.log(msg);
}

function printDivider() {
  print(`${c.dim}  ${"─".repeat(48)}${c.reset}`);
}

// ─── readline 유틸 ───

function ask(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

// ─── usage ───

function showUsage() {
  print();
  print(`${c.cyan}${c.bold}  KWIC-AXDEV Claude Code Helper${c.reset}  ${c.dim}v${pkg.version}${c.reset}`);
  print(`${c.dim}  사내 LiteLLM 프록시 환경 자동 설정 도구${c.reset}`);
  print();
  print(`  ${c.bold}명령${c.reset}`);
  printDivider();
  print(`  ${c.green}setup${c.reset}     API 키 입력 → 환경변수 + settings.json 자동 설정`);
  print(`  ${c.green}restore${c.reset}   적용한 설정을 원래 상태로 되돌리기`);
  print(`  ${c.green}status${c.reset}    현재 환경 및 환경변수 상태 확인`);
  print();
  print(`  ${c.bold}옵션${c.reset}`);
  printDivider();
  print(`  ${c.dim}-k, --key <key>${c.reset}    API 키를 인자로 전달 (setup 시 프롬프트 생략)`);
  print(`  ${c.dim}-y, --yes${c.reset}          확인 프롬프트 생략 (restore 시)`);
  print(`  ${c.dim}-v, --version${c.reset}      버전 출력`);
  print(`  ${c.dim}-h, --help${c.reset}         도움말 출력`);
  print();
  print(`  ${c.bold}사용 예시${c.reset}`);
  printDivider();
  print(`  ${c.dim}$ npx @kwic-axdev/claude-code-helper setup${c.reset}`);
  print(`  ${c.dim}$ npx @kwic-axdev/claude-code-helper setup -k sk-abc123${c.reset}`);
  print(`  ${c.dim}$ npx @kwic-axdev/claude-code-helper restore${c.reset}`);
  print(`  ${c.dim}$ npx @kwic-axdev/claude-code-helper restore -y${c.reset}`);
  print(`  ${c.dim}$ npx @kwic-axdev/claude-code-helper status${c.reset}`);
  print();
}

// ─── status ───

function cmdStatus() {
  const { isMac, isLinux, isWindows, platform } = detectPlatform();
  const osLabel = isMac ? "macOS" : isLinux ? "Linux" : isWindows ? "Windows" : platform;

  print();
  print(`  ${c.bold}현재 환경${c.reset}`);
  printDivider();
  print(`  OS            : ${osLabel}`);
  if (!isWindows) {
    print(`  Shell         : ${detectShell()}`);
    print(`  RC 파일       : ${getShellRcPath()}`);
  }
  print();
  print(`  ${c.bold}환경변수 상태${c.reset}`);
  printDivider();

  const keys = [
    "ANTHROPIC_BASE_URL",
    "ANTHROPIC_API_KEY",
    "ANTHROPIC_AUTH_TOKEN",
    "CLAUDE_CODE_MAX_OUTPUT_TOKENS",
    "CLAUDE_CODE_MAX_CONTEXT_TOKENS",
  ];

  for (const k of keys) {
    const v = process.env[k];
    if (v) {
      const display =
        k.includes("KEY") || k.includes("TOKEN")
          ? v.slice(0, 6) + "..." + v.slice(-4)
          : v;
      print(`  ${c.green}✓${c.reset} ${k.padEnd(35)} = ${display}`);
    } else {
      print(`  ${c.red}✗${c.reset} ${k.padEnd(35)} ${c.dim}(미설정)${c.reset}`);
    }
  }
  print();
}

// ─── setup ───

async function cmdSetup(apiKey) {
  const { isWindows } = detectPlatform();

  // API 키가 인자로 없으면 프롬프트
  if (!apiKey) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      print();
      print(`  ${c.dim}관리자(인프라팀)에게 발급받은 키를 입력하세요.${c.reset}`);
      print();
      apiKey = await ask(rl, `  API Key (sk-...): `);
    } finally {
      rl.close();
    }
  }

  if (!apiKey) {
    print(`\n  ${c.red}API 키가 입력되지 않았습니다.${c.reset}\n`);
    process.exit(1);
  }

  if (!apiKey.startsWith("sk-")) {
    print(`  ${c.yellow}경고: API 키가 "sk-"로 시작하지 않습니다.${c.reset}`);
  }

  print();
  print(`  ${c.cyan}설정 적용 중...${c.reset}`);
  print();

  const results = runSetup(apiKey);

  for (const r of results) {
    if (r.type === "setx-commands") {
      print();
      print(`  ${c.yellow}CMD 영구 환경변수도 설정하려면 아래 명령을 CMD에서 실행하세요:${c.reset}`);
      print();
      for (const cmd of r.commands) {
        print(`    ${c.dim}${cmd}${c.reset}`);
      }
    } else {
      print(`  ${c.green}✓${c.reset} ${r.path}`);
    }
  }

  print();
  printDivider();
  print(`  ${c.green}${c.bold}설정 완료!${c.reset}`);
  print();

  if (!isWindows) {
    const rcPath = results.find((r) => r.type === "shell-rc")?.path;
    if (rcPath) {
      print(`  ${c.yellow}현재 쉘에 적용:${c.reset}  source ${rcPath}`);
    }
  } else {
    print(`  ${c.yellow}터미널을 재시작하면 적용됩니다.${c.reset}`);
  }

  print(`  ${c.dim}적용 후:${c.reset}  cd my-project && claude`);
  print();
}

// ─── restore ───

async function cmdRestore(skipConfirm) {
  if (!skipConfirm) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      print();
      print(`  ${c.yellow}설정을 원래 상태로 되돌립니다.${c.reset}`);
      print(`  ${c.dim}백업이 있으면 백업에서 복원, 없으면 설정 블록만 제거합니다.${c.reset}`);
      print();
      const answer = await ask(rl, `  계속하시겠습니까? [y/N]: `);
      if (answer.toLowerCase() !== "y") {
        print(`\n  취소되었습니다.\n`);
        return;
      }
    } finally {
      rl.close();
    }
  }

  print();
  print(`  ${c.cyan}원복 중...${c.reset}`);
  print();

  const results = runRestore();

  if (results.length === 0) {
    print(`  ${c.dim}되돌릴 설정이 없습니다.${c.reset}`);
    print();
    return;
  }

  for (const r of results) {
    const label = r.method === "backup" ? "백업 복원" : "설정 블록 제거";
    print(`  ${c.green}✓${c.reset} [${label}] ${r.path}`);
  }

  const { isWindows } = detectPlatform();
  if (isWindows) {
    print();
    print(`  ${c.yellow}CMD 시스템 환경변수도 삭제하려면:${c.reset}`);
    print(`    ${c.dim}Win + R → sysdm.cpl → 고급 → 환경 변수에서 수동 삭제${c.reset}`);
  }

  print();
  printDivider();
  print(`  ${c.green}${c.bold}원복 완료!${c.reset} 터미널을 재시작하세요.`);
  print();
}

// ─── 인자 파싱 ───

function parseArgs(argv) {
  const args = argv.slice(2);
  const command = args.find((a) => !a.startsWith("-"));
  let apiKey = null;
  let yes = false;
  let version = false;
  let help = false;

  for (let i = 0; i < args.length; i++) {
    if ((args[i] === "--key" || args[i] === "-k") && args[i + 1]) {
      apiKey = args[++i];
    }
    if (args[i] === "--yes" || args[i] === "-y") {
      yes = true;
    }
    if (args[i] === "--version" || args[i] === "-v") {
      version = true;
    }
    if (args[i] === "--help" || args[i] === "-h") {
      help = true;
    }
  }

  return { command, apiKey, yes, version, help };
}

// ─── 메인 ───

async function main() {
  const { command, apiKey, yes, version, help } = parseArgs(process.argv);

  if (version) {
    print(pkg.version);
    return;
  }

  if (help) {
    showUsage();
    return;
  }

  switch (command) {
    case "setup":
      await cmdSetup(apiKey);
      break;
    case "restore":
      await cmdRestore(yes);
      break;
    case "status":
      cmdStatus();
      break;
    default:
      showUsage();
      break;
  }
}

main().catch((err) => {
  console.error(`\n  ${c.red}오류: ${err.message}${c.reset}\n`);
  process.exit(1);
});
