# 배포 가이드

`@kwic-axdev/claude-code-helper` 패키지를 GitHub Packages 또는 npmjs.com에 배포하는 절차입니다.

---

## 목차

1. [사전 준비](#1-사전-준비)
2. [방법 A: GitHub Packages (사내/비공개 배포)](#2-방법-a-github-packages)
3. [방법 B: npmjs.com (공개 배포)](#3-방법-b-npmjscom)
4. [버전 업데이트 및 재배포](#4-버전-업데이트-및-재배포)
5. [사용자 안내](#5-사용자-안내)

---

## 1. 사전 준비

### 1-1. GitHub Organization 생성

스코프(`@kwic-axdev`)와 동일한 이름의 GitHub Organization이 필요합니다.

1. https://github.com/organizations/plan 접속
2. **Free** 플랜으로 Organization 생성
3. Organization 이름: `kwic-axdev`

> 이미 존재하면 이 단계를 건너뜁니다.

### 1-2. GitHub Repository 생성

```bash
# Organization 아래에 레포 생성
gh repo create kwic-axdev/claude-code-helper \
  --public \
  --description "KWIC-AXDEV Claude Code 사내 프록시 환경 자동 설정 도구"
```

또는 https://github.com/organizations/kwic-axdev/repositories/new 에서 직접 생성합니다.

### 1-3. 코드 푸시

```bash
cd /path/to/support

git init
git remote add origin https://github.com/kwic-axdev/claude-code-helper.git
git add .
git commit -m "v1.0.0 초기 배포"
git push -u origin main
```

### 1-4. GitHub Personal Access Token 발급

1. https://github.com/settings/tokens → **Generate new token (classic)**
2. 필요한 권한:

| 배포 대상 | 필요한 scope |
|---|---|
| GitHub Packages | `write:packages`, `read:packages` |
| GitHub Repo | `repo` (private인 경우) |

3. 생성된 토큰을 복사해 둡니다 (`ghp_...`)

---

## 2. 방법 A: GitHub Packages

비공개 또는 Organization 내부용으로 배포할 때 사용합니다.

### 2-1. package.json에 publishConfig 추가

```json
{
  "publishConfig": {
    "registry": "https://npm.pkg.github.com"
  }
}
```

이 설정은 이미 추가해야 합니다. 아래 명령으로 확인:

```bash
# package.json에 publishConfig가 없으면 추가
node -e "
const pkg = require('./package.json');
pkg.publishConfig = { registry: 'https://npm.pkg.github.com' };
require('fs').writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
"
```

### 2-2. npm 인증

```bash
npm login --registry=https://npm.pkg.github.com --scope=@kwic-axdev
```

프롬프트가 나타나면:

```
Username: GitHub 사용자명
Password: ghp_... (Personal Access Token)
Email: GitHub 이메일
```

또는 `.npmrc` 파일을 직접 생성:

```bash
# 프로젝트 루트 또는 ~/.npmrc
echo "//npm.pkg.github.com/:_authToken=ghp_여기에토큰" >> ~/.npmrc
echo "@kwic-axdev:registry=https://npm.pkg.github.com" >> ~/.npmrc
```

### 2-3. 배포

```bash
npm publish
```

성공하면 아래에서 확인 가능:
- https://github.com/orgs/kwic-axdev/packages

### 2-4. 사용자가 설치할 때

사용자도 GitHub Packages 인증이 필요합니다.

```bash
# 1. 사용자 ~/.npmrc에 추가
echo "//npm.pkg.github.com/:_authToken=ghp_사용자토큰" >> ~/.npmrc
echo "@kwic-axdev:registry=https://npm.pkg.github.com" >> ~/.npmrc

# 2. 실행
npx @kwic-axdev/claude-code-helper setup
```

---

## 3. 방법 B: npmjs.com

공개 배포할 때 사용합니다. 인증 없이 누구나 `npx`로 바로 실행 가능합니다.

### 3-1. npmjs.com 계정 준비

1. https://www.npmjs.com/signup 에서 계정 생성
2. Organization 생성: https://www.npmjs.com/org/create → 이름: `kwic-axdev`

### 3-2. npm 로그인

```bash
npm login
```

### 3-3. 배포

스코프 패키지는 기본이 private이므로, 공개 배포 시 `--access public` 필수:

```bash
npm publish --access public
```

성공하면 아래에서 확인 가능:
- https://www.npmjs.com/package/@kwic-axdev/claude-code-helper

### 3-4. 사용자가 설치할 때

별도 인증 없이 바로 사용 가능:

```bash
npx @kwic-axdev/claude-code-helper setup
```

---

## 4. 버전 업데이트 및 재배포

### 4-1. 버전 올리기

```bash
# 패치 (1.0.0 → 1.0.1) — 버그 수정
npm version patch

# 마이너 (1.0.0 → 1.1.0) — 기능 추가
npm version minor

# 메이저 (1.0.0 → 2.0.0) — 호환성 깨지는 변경
npm version major
```

> `npm version`은 package.json 수정 + git commit + git tag를 자동으로 합니다.

### 4-2. 재배포

```bash
# GitHub Packages
npm publish

# npmjs.com
npm publish --access public
```

### 4-3. git 태그 푸시

```bash
git push origin main --tags
```

### 4-4. GitHub Release 생성 (선택)

```bash
gh release create v1.0.0 \
  --title "v1.0.0" \
  --notes "초기 배포: setup / restore / status 명령 지원"
```

---

## 5. 사용자 안내

배포 완료 후, 팀원에게 공유할 내용:

### GitHub Packages 배포 시

```
# 최초 1회: npm 인증 설정
echo "//npm.pkg.github.com/:_authToken=ghp_토큰" >> ~/.npmrc
echo "@kwic-axdev:registry=https://npm.pkg.github.com" >> ~/.npmrc

# 설정
npx @kwic-axdev/claude-code-helper setup

# 원복
npx @kwic-axdev/claude-code-helper restore

# 상태 확인
npx @kwic-axdev/claude-code-helper status
```

### npmjs.com 배포 시

```
# 설정 (인증 불필요)
npx @kwic-axdev/claude-code-helper setup

# 원복
npx @kwic-axdev/claude-code-helper restore

# 상태 확인
npx @kwic-axdev/claude-code-helper status
```

---

## 요약 비교

| | GitHub Packages | npmjs.com |
|---|---|---|
| 공개 범위 | Organization 내부 (또는 public) | 전체 공개 |
| 사용자 인증 | `.npmrc` 토큰 설정 필요 | 불필요 |
| 비용 | 무료 (public), 유료 (private) | 무료 (public) |
| URL | `npm.pkg.github.com` | `registry.npmjs.org` |
| 추천 상황 | 사내 비공개 도구 | 외부 공개 도구 |
