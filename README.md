# @kwic-axdev/claude-code-helper

사내 LiteLLM 프록시 환경에서 Claude Code를 사용하기 위한 **자동 설정 / 원복 도구**입니다.

API 키 하나만 입력하면 macOS, Linux, Windows 환경을 자동으로 감지하고, 필요한 환경변수와 설정 파일을 한 번에 구성합니다.

## 구조

```
┌──────────────────────────────────────────────┐
│  Claude Code / VS Code / JetBrains / OpenCode │
└────────────────┬─────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│  LiteLLM 프록시 (192.168.55.10:4000) │
└────────────────┬─────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────┐
│  자체 모델 (Qwen3.5-27B AWQ)         │
└──────────────────────────────────────┘
```

---

## 요구사항

- **Node.js 18 이상**
- **사내 네트워크(VPN) 연결 필수**
- 관리자(인프라팀)로부터 발급받은 API 키 (`sk-...`)

---

## 설치 및 실행

### npx (설치 없이 바로 실행)

```bash
npx @kwic-axdev/claude-code-helper setup
```

### 전역 설치

```bash
npm install -g @kwic-axdev/claude-code-helper
claude-code-helper setup
```

---

## 명령어

### `setup` — 환경 설정

API 키를 입력받아 환경변수와 `~/.claude/settings.json`을 자동 설정합니다.

```bash
# 대화형 (키 입력 프롬프트)
claude-code-helper setup

# 비대화형 (키를 인자로 전달)
claude-code-helper setup -k sk-발급받은키
```

**설정되는 항목:**

| 환경변수 | 값 |
|---|---|
| `ANTHROPIC_BASE_URL` | `http://192.168.55.10:4000/` |
| `ANTHROPIC_API_KEY` | 입력한 API 키 |
| `ANTHROPIC_AUTH_TOKEN` | 입력한 API 키 |
| `CLAUDE_CODE_MAX_OUTPUT_TOKENS` | `32768` |
| `CLAUDE_CODE_MAX_CONTEXT_TOKENS` | `200000` |

**OS별 설정 위치:**

| OS | 쉘 설정 파일 | Claude 설정 |
|---|---|---|
| macOS | `~/.zshrc` | `~/.claude/settings.json` |
| Linux | `~/.bashrc` 또는 `~/.zshrc` | `~/.claude/settings.json` |
| Windows | PowerShell 프로필 (`$PROFILE`) | `~/.claude/settings.json` |

설정 후:

```bash
# macOS / Linux — 현재 쉘에 즉시 반영
source ~/.zshrc   # 또는 source ~/.bashrc

# Windows — 터미널 재시작

# Claude Code 실행
cd my-project
claude
```

### `restore` — 설정 원복

`setup`으로 적용한 설정을 원래 상태로 되돌립니다.

```bash
# 확인 프롬프트 포함
claude-code-helper restore

# 확인 없이 즉시 원복
claude-code-helper restore -y
```

**원복 방식:**

1. `.kwic-axdev-backup` 백업 파일이 있으면 백업에서 복원
2. 백업이 없으면 마커 주석(`# ── KWIC-AXDEV Claude Code 설정 ──`) 블록만 정확히 제거
3. `settings.json`은 해당 `env` 키만 삭제 (다른 설정은 유지)

### `status` — 환경 확인

현재 OS, 쉘, 환경변수 설정 상태를 확인합니다.

```bash
claude-code-helper status
```

출력 예시:

```
  현재 환경
  ────────────────────────────────────────────────
  OS            : macOS
  Shell         : zsh
  RC 파일       : /Users/user/.zshrc

  환경변수 상태
  ────────────────────────────────────────────────
  ✓ ANTHROPIC_BASE_URL                  = http://192.168.55.10:4000/
  ✓ ANTHROPIC_API_KEY                   = sk-abc...x7z9
  ✓ ANTHROPIC_AUTH_TOKEN                = sk-abc...x7z9
  ✓ CLAUDE_CODE_MAX_OUTPUT_TOKENS       = 32768
  ✓ CLAUDE_CODE_MAX_CONTEXT_TOKENS      = 200000
```

---

## 옵션

| 옵션 | 설명 | 사용 가능한 명령 |
|---|---|---|
| `-k, --key <key>` | API 키를 인자로 전달 (프롬프트 생략) | `setup` |
| `-y, --yes` | 확인 프롬프트 생략 | `restore` |
| `-v, --version` | 버전 출력 | 전체 |
| `-h, --help` | 도움말 출력 | 전체 |

---

## Windows 추가 안내

### PowerShell

`setup`을 실행하면 PowerShell 프로필(`$PROFILE`)에 자동 설정됩니다.
새 PowerShell 창을 열면 바로 적용됩니다.

### CMD (명령 프롬프트)

CMD를 주로 사용한다면, `setup` 실행 후 출력되는 `setx` 명령을 CMD에서 실행하세요.

```cmd
setx ANTHROPIC_BASE_URL "http://192.168.55.10:4000/"
setx ANTHROPIC_API_KEY "sk-발급받은키"
setx ANTHROPIC_AUTH_TOKEN "sk-발급받은키"
setx CLAUDE_CODE_MAX_OUTPUT_TOKENS "32768"
setx CLAUDE_CODE_MAX_CONTEXT_TOKENS "200000"
```

### 시스템 환경변수 (GUI)

`Win + R` → `sysdm.cpl` → 고급 → 환경 변수 → 사용자 변수에서 수동 추가할 수도 있습니다.

---

## 문제 해결

### 연결 오류

| 증상 | 해결 |
|---|---|
| `Connection refused` | VPN 연결 확인, 관리자에게 서버 상태 문의 |
| `401 Unauthorized` | `claude-code-helper status`로 키 확인 후 `setup` 재실행 |
| `ContextWindowExceededError` | Claude Code에서 `/compact`로 대화 압축 |

### 설정이 적용되지 않을 때

```bash
# 환경변수 직접 확인
# macOS / Linux
env | grep ANTHROPIC

# Windows PowerShell
Get-ChildItem Env: | Where-Object { $_.Name -match "ANTHROPIC" }

# 연결 테스트
curl -s http://192.168.55.10:4000/health
```

### 원복 후에도 설정이 남아 있을 때

1. `claude-code-helper restore -y` 재실행
2. 쉘 RC 파일(`~/.zshrc` 등)을 직접 열어 `# ── KWIC-AXDEV` 블록 확인
3. `~/.claude/settings.json`에서 `env` 블록 수동 삭제

---

## 보안 주의사항

- API 키를 **Git에 커밋하지 마세요**
- API 키를 슬랙/메신저에 평문으로 공유하지 마세요
- 키가 노출되었다면 즉시 관리자에게 재발급 요청

---

## 라이선스

MIT
