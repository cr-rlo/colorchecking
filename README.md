# ColorCheck

**누구나 읽기 좋은 색상 조합을 만들 수 있도록 돕는 색상 접근성 도구**

ColorCheck는 글자색과 배경색의 대비를 확인하고, WCAG 색상 대비 기준을 충족하는 색상 조합을 추천하는 웹 애플리케이션입니다. 웹·앱 디자인뿐 아니라 PPT, 보고서, 포스터를 제작할 때 가독성을 점검하는 참고 도구로 사용할 수 있습니다.

현재 상태: 릴리스 후보(v1.0.0-rc.1). GitHub Pages 배포 및 실제 브라우저 검수는 별도 확인이 필요합니다.

## 프로젝트 배경

색상 조합을 선택하는 과정에서 심미성만 고려하면 글자가 배경에 묻혀 정보를 읽기 어려워질 수 있습니다. 단순히 대비율을 계산하는 데 그치지 않고, 평가 기준의 의미를 설명하고 조건을 만족하는 색상을 직접 추천하도록 설계했습니다.

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 실시간 대비 검사 | 일반 글자 및 큰 글자의 AA·AAA 기준을 각각 평가 |
| 글자색 추천 | 현재 배경에서 선택한 대비 기준을 충족하는 검정·흰색 글자색 추천 |
| 접근성 팔레트 | 유사색·보색·삼각 배색과 각 배경에 맞는 글자색 추천; 필요하면 배경 명도 조정 |
| 용도별 디자인 | PPT, 문서, 웹·앱, 포스터용 색상 역할과 실제 사용 예시 제공 |
| 보관함 | 색상 조합, 용도, 추천 기준을 브라우저에 저장하고 복원 |
| JSON 백업 | 기기·브라우저 간 수동 이전, 파일 검증, 중복 조합 처리 |
| 색각 시뮬레이션 | 적색맹·녹색맹·청황색맹의 시각적 차이 근사 |
| 이미지 색상 추출 | 로컬 이미지에서 대표 색상 추출 |
| 리포트 | 대비 검사 및 색각 시뮬레이션 결과 인쇄·PDF 저장 |
| UI 접근성 | 다크 모드, 반응형 레이아웃, 키보드 포커스 및 섹션 바로가기 |

## 실행 방법

압축을 풀고 파일 구조를 유지한 상태에서 `index.html`을 브라우저로 열면 됩니다. 개발 중에는 VS Code Live Server 또는 로컬 HTTP 서버를 사용할 수 있습니다.

Python이 설치되어 있다면 프로젝트 루트에서 다음 명령으로 실행할 수 있습니다.

```sh
python3 -m http.server 8000
```

브라우저에서 `http://localhost:8000`에 접속하세요. 별도의 API 키, 회원가입, 서버 구축 또는 npm 설치가 필요하지 않습니다. 일부 브라우저는 로컬 파일에서 복사·저장 동작을 제한할 수 있으므로 로컬 HTTP 서버 사용을 권장합니다.

## 기술 스택

- **HTML5:** 시맨틱 구조, 입력 컨트롤, 대화상자
- **CSS3:** Grid, Flexbox, 반응형 UI, 디자인 토큰, 인쇄 스타일
- **JavaScript:** DOM 이벤트 처리, 순수 색상 계산 함수, 모듈별 API
- **Web APIs:** localStorage, File, Canvas, Blob, Clipboard
- **Node.js:** 외부 의존성이 없는 자동 테스트
- **GitHub Actions:** 푸시·PR 시 회귀 및 정적 검사 실행하도록 구성(원격 실행 미확인)
- **배포 예정:** GitHub Pages

별도의 런타임 라이브러리나 외부 API 없이 실행됩니다. 로컬 파일 실행 호환성을 유지하기 위해 ES modules 대신 IIFE와 단일 ColorCheck 네임스페이스로 기능을 분리했습니다.

## 설계 및 구현

```mermaid
flowchart TD
    U[사용자 입력] --> UI[대비 검사 · 추천 · 보관함 UI]
    UI --> CORE[색상 계산 및 추천 엔진]
    UI --> MODEL[팔레트 검증 및 데이터 모델]
    MODEL --> CORE
    UI --> STORAGE[저장소 계층]
    STORAGE --> LOCAL[(localStorage)]
    UI --> BACKUP[JSON 백업과 복원]
    BACKUP --> MODEL
    BACKUP --> STORAGE
```

### 대비율 계산

sRGB 채널을 선형 색 공간으로 변환해 상대 휘도를 계산한 뒤, 두 색의 대비율을 구합니다.

```text
L = 0.2126 × R_linear + 0.7152 × G_linear + 0.0722 × B_linear
contrast = (L_lighter + 0.05) / (L_darker + 0.05)
```

판정에는 반올림하지 않은 실제 값을 사용하며, 화면에는 소수 둘째 자리까지 표시합니다.

| 기준 | 일반 글자 | 큰 글자 |
| --- | ---: | ---: |
| AA | 4.5:1 | 3:1 |
| AAA | 7:1 | 4.5:1 |

### 접근성 기반 추천

- 기준색의 HSL 색상값을 활용해 유사색, 보색, 삼각 배색을 생성합니다.
- 각 배경에서 검정과 흰색의 대비를 계산하고 더 높은 쪽을 선택합니다.
- 선택된 기준으로 부족할 경우 해당 색상의 명도 후보를 탐색하여 기준에 맞게 조정합니다.
- 용도별 디자인 추천은 제목, 본문, 강조, 표 또는 그래프 등 역할에 따라 대비 조건을 적용합니다.
- PPT 그래프 막대와 배경의 대비는 별도 3:1 참고 기준으로 평가합니다.

### 저장소 및 파일 검증

- 저장·조회 로직을 UI와 분리하여 추후 클라우드 저장소로 확장할 수 있는 구조로 설계했습니다.
- JSON 백업은 포맷 버전, 색상 코드, 팔레트 유형을 검증합니다.
- 가져온 대비 수치를 그대로 신뢰하지 않고 색상으로 다시 계산합니다.
- 중복 항목은 건너뛰고, 이름이 충돌하는 별도 조합은 이름을 조정해 저장합니다.

## 테스트

프로젝트 루트에서 Node.js 24 환경을 권장합니다.

```sh
node tests/regression.cjs
node tests/ui-static.cjs
```

| 검증 항목 | 로컬 실행 결과 |
| --- | --- |
| 용도별 디자인 설정 | 3,456건 통과 |
| 접근성 팔레트 색상 쌍 | 3,888건 통과 |
| 인터페이스 주요 색상 대비 | 44쌍 통과 |
| 모의 DOM의 입력, 저장·복원, JSON 병합 | 통과 |
| 요소 ID, 링크 연결 및 자산 경로 | 통과 |

이 수치는 테스트용 입력 조합에 대한 자동화 검증 결과이며, 실제 사용자의 접근성 만족도나 전체 WCAG 적합성을 의미하지 않습니다. 브라우저 렌더링, 키보드 실제 조작, 다운로드, 모바일 화면은 [출시 점검표](docs/RELEASE-CHECKLIST.md)에서 별도 확인합니다.

## 파일 구조

```text
ColorCheck/
├── index.html
├── css/style.css
├── js/
│   ├── dom.js, main.js
│   ├── color.js, engine.js, model.js
│   ├── storage.js, backupData.js, backup.js
│   ├── contrast.js, palette.js, collection.js
│   └── vision.js, image.js, report.js, appearance.js
├── tests/
│   ├── regression.cjs
│   └── ui-static.cjs
├── docs/
├── .github/workflows/ci.yml
├── .gitignore
├── .nojekyll
├── CHANGELOG.md
├── LICENSE
└── README.md
```

## 데이터 처리와 한계

ColorCheck 자체는 계정 정보나 업로드 이미지를 별도 서버에 전송하지 않습니다. 이미지 색상 추출은 브라우저의 Canvas에서 처리합니다. 팔레트는 현재 브라우저의 사이트 저장 공간에 저장되며, 다른 기기로 이동할 때 JSON 백업을 사용해야 합니다. 호스팅 제공자는 별도의 접속 로그를 처리할 수 있습니다.

WCAG는 웹 콘텐츠 접근성 지침이며, PPT·문서는 대비율을 가독성 참고 지표로 활용합니다. 색각 시뮬레이션은 개인의 실제 시각 경험을 완벽하게 재현하지 않습니다. 현재는 색상 대비를 중심으로 평가하며 전체 웹사이트 접근성 적합성을 인증하지 않습니다.

## 향후 계획

- 실제 브라우저 및 모바일 기기에서 사용성 확인
- 클라우드 데이터베이스, 로그인, 계정별 팔레트 동기화
- 팔레트 공유 링크와 사용자 피드백을 통한 개선

## 참고 자료

- [W3C WCAG: Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [W3C WCAG: Contrast (Enhanced)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)
- [MDN: localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- [GitHub Pages 배포 안내](docs/DEPLOYMENT.md)

## 라이선스

[MIT License](LICENSE). 저작권자: cr-rlo.
