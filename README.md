# ColorCheck

> 누구나 읽기 좋은 색상 조합을 만들 수 있도록 돕는 색상 접근성 도구

[![GitHub Actions](https://github.com/cr-rlo/colorchecking/actions/workflows/ci.yml/badge.svg)](https://github.com/cr-rlo/colorchecking/actions/workflows/ci.yml)
![License](https://img.shields.io/badge/License-MIT-green)
![Version](https://img.shields.io/badge/Version-1.0.0--rc.1-blue)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-F7DF1E?logo=javascript&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/Deployment-GitHub%20Pages-222222?logo=github)

## 서비스 바로가기

🌐 **[ColorCheck 사용하기](https://cr-rlo.github.io/colorchecking/)**

별도의 설치나 회원가입 없이 브라우저에서 바로 이용할 수 있습니다.

---

## 프로젝트 소개

ColorCheck는 글자색과 배경색의 대비율을 분석하고,
WCAG 색상 대비 기준을 충족하는 색상 조합을 추천하는
웹 기반 색상 접근성 서비스입니다.

웹사이트와 애플리케이션뿐만 아니라 PPT, 보고서,
일반 문서, 포스터 등을 제작할 때도 읽기 쉬운 색상 조합을
찾을 수 있도록 설계했습니다.

현재 GitHub Pages를 통해 공개 배포 중이며,
GitHub Actions를 활용한 자동화 테스트를 운영하고 있습니다.

## 개발 배경

색상을 선택하는 과정에서 심미적인 요소만 고려하면
배경색과 글자색을 구분하기 어려워 정보 전달력이 저하될 수 있습니다.

기존의 단순한 색상 조합 도구에서 나아가 다음과 같은
문제를 해결하고자 ColorCheck를 개발했습니다.

- 색상 조합의 가독성을 객관적으로 평가하기 어려운 문제
- 전문적인 접근성 기준을 일반 사용자가 이해하기 어려운 문제
- 디자인 용도별로 적절한 색상을 선택하기 어려운 문제
- 만족하는 색상 조합을 저장하고 재사용하기 어려운 문제

단순히 색상 대비율을 계산하는 데 그치지 않고,
검사 결과의 의미를 설명하고 기준을 충족하는 색상 조합을
직접 추천하도록 구현했습니다.

---

## 주요 기능

### 1. 실시간 색상 대비 검사

- 배경색 및 글자색 선택
- HEX 색상 코드 직접 입력
- 실시간 색상 대비율 계산
- WCAG AA 및 AAA 기준 충족 여부 확인
- 일반 글자와 큰 글자 기준 구분
- 검사 결과에 따른 개선 방향 안내
- 실시간 디자인 미리보기

### 2. 읽기 쉬운 글자색 추천

- 현재 배경색에 어울리는 글자색 추천
- WCAG AA 또는 AAA 추천 기준 선택
- 선택한 가독성 기준에 따른 추천
- 기준을 충족하는 색상과 대비율 표시

### 3. 접근성 맞춤 컬러 팔레트

- 유사색(Analogous)
- 보색(Complementary)
- 삼각 배색(Triadic)
- 기준 배경색과 어울리는 색상 조합 생성
- 개별 배경색에 적합한 글자색 추천
- 접근성 기준에 따른 배경색 명도 조정
- 색상 코드 복사 및 팔레트 저장

### 4. 용도별 디자인 색상 추천

디자인의 목적에 따라 색상의 역할과 조합을 추천합니다.

| 디자인 용도 | 추천 색상 및 검증 항목 |
| --- | --- |
| 프레젠테이션 · PPT | 슬라이드 배경, 제목, 본문, 그래프 |
| 보고서 · 일반 문서 | 문서 배경, 제목, 본문, 강조 색상 |
| 웹사이트 · 앱 | 배경, 본문, 주요 UI 색상 |
| 포스터 · 카드뉴스 | 배경, 제목, 정보 전달 및 강조 색상 |

용도에 따른 실제 디자인 미리보기와
역할별 색상 대비 결과를 함께 제공합니다.

### 5. 팔레트 보관함

- 현재 검사 중인 색상 조합 저장
- 추천 팔레트 저장
- 용도별 디자인 색상 조합 저장
- 사용자 정의 팔레트 생성
- 저장된 색상 조합 불러오기 및 삭제
- JSON 파일을 통한 백업 및 복원
- 중복 팔레트 처리

### 6. 색각 이상 시뮬레이션

현재 색상 조합이 다양한 색각 특성에서
어떻게 보일 수 있는지 근사하여 제공합니다.

- 일반 시야
- 적색맹(Protanopia)
- 녹색맹(Deuteranopia)
- 청황색맹(Tritanopia)

시뮬레이션 결과는 수학적 근사이며,
실제 개인의 시각 경험과 완전히 일치하지는 않습니다.

### 7. 이미지 색상 추출

- PNG, JPG, WEBP 이미지 지원
- Canvas API를 활용한 대표 색상 추출
- 추출된 색상 코드 확인 및 활용
- 브라우저 내부 이미지 처리

업로드한 이미지는 ColorCheck의 별도 서버로
전송하지 않습니다.

### 8. 접근성 검사 리포트

- 현재 색상 조합의 대비율
- WCAG 기준 충족 여부
- 검사 결과 및 개선 방향
- 색각 이상 시뮬레이션 결과
- 브라우저 인쇄 기능을 활용한 PDF 저장

### 9. 사용자 인터페이스

- 라이트 모드 및 다크 모드
- 반응형 레이아웃
- 주요 기능 바로가기
- 키보드 탐색 및 포커스 표시
- 접근 가능한 입력 컨트롤
- 사용자의 테마 설정 유지

---

## 기술 스택

| 분류 | 기술 |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Layout | CSS Grid, Flexbox |
| Browser API | Canvas API, Clipboard API, File API, Blob |
| Storage | localStorage, JSON |
| Testing | Node.js |
| CI | GitHub Actions |
| Deployment | GitHub Pages |
| Version Control | Git, GitHub |

별도의 프레임워크, 외부 런타임 라이브러리,
유료 API 없이 구현했습니다.

---

## 시스템 아키텍처

```mermaid
flowchart TD
    U[사용자] --> UI[사용자 인터페이스]

    UI --> INPUT[색상 입력]
    UI --> COLLECTION[팔레트 보관함]
    UI --> IMAGE[이미지 업로드]

    INPUT --> ENGINE[색상 계산 엔진]

    ENGINE --> CONTRAST[대비율 계산]
    ENGINE --> RECOMMEND[글자색 추천]
    ENGINE --> PALETTE[팔레트 생성]
    ENGINE --> VISION[색각 시뮬레이션]

    IMAGE --> CANVAS[Canvas API]
    CANVAS --> ENGINE

    CONTRAST --> RESULT[실시간 결과]
    RECOMMEND --> RESULT
    PALETTE --> RESULT
    VISION --> RESULT

    RESULT --> REPORT[접근성 리포트]

    COLLECTION --> MODEL[데이터 검증]
    MODEL --> STORAGE[저장소 계층]
    STORAGE --> LOCAL[(localStorage)]

    COLLECTION --> BACKUP[JSON 백업 및 복원]
    BACKUP --> MODEL
```

사용자 인터페이스, 색상 계산 엔진, 데이터 모델,
저장소 처리 로직을 분리하여 유지보수성과 확장성을
고려했습니다.

로컬 파일 실행과의 호환성을 유지하기 위해
ES Modules 대신 IIFE와 단일 ColorCheck 네임스페이스를
활용한 모듈 구조를 적용했습니다.

---

## 핵심 구현 로직

### 1. WCAG 색상 대비율 계산

sRGB 색상값을 선형 RGB 값으로 변환한 후
상대 휘도를 계산합니다.

상대 휘도 계산식:

```text
L = 0.2126 × R_linear
  + 0.7152 × G_linear
  + 0.0722 × B_linear
```

대비율 계산식:

```text
Contrast Ratio = (L_lighter + 0.05)
                 / (L_darker + 0.05)
```

대비율은 최소 1:1부터 최대 21:1까지의 값을 가집니다.

WCAG 기준에 따른 색상 대비 평가:

| 접근성 기준 | 일반 글자 | 큰 글자 |
| --- | ---: | ---: |
| AA · 기본 기준 | 4.5:1 이상 | 3:1 이상 |
| AAA · 높은 기준 | 7:1 이상 | 4.5:1 이상 |

화면에는 소수 둘째 자리까지 표시하지만,
접근성 기준의 충족 여부는 반올림하지 않은 실제 값을
사용하여 판정합니다.

### 2. 접근성 기반 색상 추천 알고리즘

1. 사용자가 기준 색상을 선택합니다.
2. HEX 색상값을 HSL 색상값으로 변환합니다.
3. 색상환을 기반으로 유사색, 보색, 삼각 배색을 생성합니다.
4. 각 배경색에서 검정색과 흰색의 대비율을 계산합니다.
5. 접근성 기준을 만족하는 글자색을 선택합니다.
6. 선택한 기준을 충족하지 못할 경우 배경색의 명도를 조정합니다.
7. 최종 색상 조합의 대비율을 다시 검증합니다.

추천 팔레트는 단순히 어울리는 색상을 생성하는 것이 아니라,
배경색과 실제 글자색의 가독성을 함께 검증합니다.

### 3. 용도별 색상 역할 설계

웹사이트, PPT, 보고서, 포스터 등 사용 목적에 따라
필요한 색상 역할을 구분했습니다.

배경, 제목, 본문, 강조 색상 등을 독립적인 역할로 정의하고
역할 간 대비율을 검증합니다.

텍스트 대비 기준과 그래프 등 비텍스트 요소의
대비 참고 기준을 구분하여 적용합니다.

### 4. 데이터 저장 및 검증

사용자가 저장한 팔레트는 localStorage를 활용하여
브라우저 내부에 보관합니다.

저장소 처리 로직을 UI와 분리하여
추후 데이터베이스와 연동할 수 있도록 설계했습니다.

JSON 백업 및 복원 과정에는 다음 검증 로직을 적용했습니다.

- JSON 파일 형식 검증
- 데이터 구조 및 포맷 버전 검증
- HEX 색상 코드 유효성 검사
- 팔레트 유형 검증
- 저장된 대비율 재계산
- 중복 팔레트 확인
- 기존 데이터와 새 데이터 병합
- 팔레트 이름 충돌 처리

백업 파일에 저장된 대비율을 그대로 신뢰하지 않고
실제 색상값을 기준으로 다시 계산합니다.

---

## 프로젝트 구조

```text
colorchecking/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── dom.js
│   ├── main.js
│   ├── color.js
│   ├── engine.js
│   ├── model.js
│   ├── storage.js
│   ├── backupData.js
│   ├── contrast.js
│   ├── palette.js
│   ├── collection.js
│   ├── backup.js
│   ├── vision.js
│   ├── image.js
│   ├── report.js
│   └── appearance.js
│
├── tests/
│   ├── regression.cjs
│   └── ui-static.cjs
│
├── docs/
│   ├── DEPLOYMENT.md
│   └── RELEASE-CHECKLIST.md
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── .gitignore
├── .nojekyll
├── CHANGELOG.md
├── LICENSE
└── README.md
```

## JavaScript 모듈 구성

| 파일 | 담당 기능 |
| --- | --- |
| `dom.js` | DOM 관련 공통 처리 |
| `main.js` | 애플리케이션 초기화 |
| `color.js` | 색상 변환 및 계산 |
| `engine.js` | 색상 추천 및 디자인 생성 엔진 |
| `model.js` | 데이터 모델 및 유효성 검사 |
| `storage.js` | 브라우저 저장소 관리 |
| `backupData.js` | 백업 데이터 검증 및 병합 |
| `contrast.js` | 대비율 검사 |
| `palette.js` | 팔레트 생성 및 표시 |
| `collection.js` | 사용자 팔레트 보관함 |
| `backup.js` | JSON 파일 백업 및 복원 |
| `vision.js` | 색각 이상 시뮬레이션 |
| `image.js` | 이미지 색상 추출 |
| `report.js` | 접근성 검사 리포트 |
| `appearance.js` | 사용자 테마 및 화면 설정 |

---

## 테스트 및 품질 관리

Node.js를 활용하여 외부 의존성 없는 자동화 테스트를
구성했습니다.

### 자동화 테스트 결과

| 검증 항목 | 결과 |
| --- | --- |
| 용도별 디자인 설정 3,456건 | PASS |
| 접근성 팔레트 색상 쌍 3,888건 | PASS |
| 인터페이스 색상 대비 44쌍 | PASS |
| 모의 DOM 기반 초기화 및 입력 처리 | PASS |
| 팔레트 저장, 복원 및 삭제 | PASS |
| JSON 데이터 검증 및 병합 | PASS |
| 기존 저장 데이터 호환성 | PASS |
| HTML 요소 ID 및 자산 경로 | PASS |
| JavaScript 문법 검사 | PASS |

위 수치는 테스트용 입력 조합에 대한 자동화 검증 결과이며,
실제 이용자의 접근성 만족도나 전체 WCAG 적합성을
의미하지 않습니다.

### 테스트 실행 방법

Node.js 24 환경을 권장합니다.

```bash
node tests/regression.cjs
```

```bash
node tests/ui-static.cjs
```

### GitHub Actions

GitHub Actions를 활용하여 코드를 푸시하거나
Pull Request를 생성할 때 자동으로 테스트를 실행합니다.

```mermaid
flowchart LR
    A[코드 수정] --> B[Git Commit]
    B --> C[Git Push]
    C --> D[GitHub Actions]
    D --> E[회귀 테스트]
    D --> F[정적 검사]
    D --> G[JavaScript 문법 검사]
```

최초 GitHub Actions 원격 테스트 실행에서
전체 테스트가 통과했습니다.

- [자동화 테스트 실행 기록](https://github.com/cr-rlo/colorchecking/actions)
- [최초 테스트 통과 결과](https://github.com/cr-rlo/colorchecking/actions/runs/51422906420)
- [출시 점검표](docs/RELEASE-CHECKLIST.md)

---

## 실행 방법

### 방법 1. 공개 웹사이트 이용

아래 링크를 통해 별도의 설치 없이 서비스를 이용할 수 있습니다.

https://cr-rlo.github.io/colorchecking/

### 방법 2. 로컬 환경에서 실행

```bash
git clone https://github.com/cr-rlo/colorchecking.git
```

```bash
cd colorchecking
```

프로젝트 폴더에서 `index.html`을 실행합니다.

VS Code의 Live Server 확장 프로그램을 이용하거나
Python HTTP 서버를 실행할 수도 있습니다.

```bash
python3 -m http.server 8000
```

브라우저에서 다음 주소로 접속합니다.

```text
http://localhost:8000
```

별도의 API 키, 패키지 설치, 회원가입은 필요하지 않습니다.

일부 브라우저는 로컬 파일에서 복사 및 저장 기능을
제한할 수 있으므로 로컬 HTTP 서버 사용을 권장합니다.

---

## 배포 환경

| 항목 | 내용 |
| --- | --- |
| 배포 플랫폼 | GitHub Pages |
| 배포 브랜치 | main |
| 배포 방식 | 정적 웹사이트 배포 |
| 프로토콜 | HTTPS |
| 빌드 도구 | 별도 빌드 과정 없음 |
| 서비스 주소 | https://cr-rlo.github.io/colorchecking/ |

main 브랜치의 변경사항을 기반으로
공개 웹사이트가 갱신됩니다.

별도 백엔드 서버 없이 브라우저에서
핵심 기능을 실행하도록 구현했습니다.

현재 공개 배포를 완료했으며,
공개 환경에서 주요 기능의 동작을 확인했습니다.
전체 기능 및 다양한 모바일 환경에 대한 검수도
추가로 진행할 예정입니다.

---

## 데이터 처리 및 개인정보

ColorCheck는 현재 회원가입 및 로그인 기능을
사용하지 않습니다.

- 사용자 팔레트는 브라우저의 localStorage에 저장됩니다.
- 업로드한 이미지는 브라우저 내부에서 처리됩니다.
- ColorCheck는 사용자의 팔레트나 이미지를 별도 서버에 전송하지 않습니다.
- 다른 기기 또는 브라우저에서는 JSON 백업 및 복원 기능을 사용할 수 있습니다.
- 호스팅 서비스 제공자는 별도의 접속 로그를 처리할 수 있습니다.

브라우저 저장 데이터를 삭제하거나 다른 브라우저를 사용하면
저장된 팔레트에 자동으로 접근할 수 없습니다.

---

## 서비스 한계 및 개선 방향

현재 ColorCheck는 WCAG 기준 중 색상 대비를 중심으로 평가합니다.

따라서 검사 결과가 기준을 충족한다고 해서
해당 웹사이트가 모든 WCAG 접근성 기준을 만족하거나
접근성 인증을 받은 것을 의미하지는 않습니다.

WCAG는 웹 콘텐츠 접근성 지침이지만,
PPT 및 일반 문서에서도 색상 가독성을 판단하기 위한
참고 기준으로 활용할 수 있습니다.

실제 문서의 글꼴, 굵기, 글자 크기, 출력 환경 등도
가독성에 영향을 줄 수 있으므로 함께 고려해야 합니다.

---

## 개발 로드맵

### Phase 1. 핵심 기능 구현

- [x] 색상 대비율 계산
- [x] WCAG 접근성 기준 검사
- [x] 실시간 미리보기
- [x] 글자색 추천
- [x] 접근성 맞춤 팔레트 생성
- [x] 용도별 디자인 추천

### Phase 2. 사용자 편의 기능

- [x] 라이트 및 다크 모드
- [x] 팔레트 저장 및 복원
- [x] 사용자 정의 팔레트
- [x] JSON 백업 및 가져오기
- [x] 색각 이상 시뮬레이션
- [x] 이미지 색상 추출
- [x] 접근성 검사 리포트

### Phase 3. 코드 품질 및 서비스 배포

- [x] JavaScript 모듈 분리
- [x] 저장소 처리 계층 분리
- [x] 자동화 테스트 구축
- [x] GitHub Actions 연동
- [x] GitHub Pages 공개 배포
- [x] MIT 라이선스 적용
- [x] 프로젝트 문서 작성
- [ ] 모바일 및 브라우저 호환성 최종 검수
- [ ] v1.0.0 정식 릴리스

### Phase 4. 백엔드 및 서비스 확장

- [ ] 회원가입 및 로그인
- [ ] 데이터베이스 연동
- [ ] 사용자별 팔레트 관리
- [ ] 여러 기기 간 팔레트 동기화
- [ ] 팔레트 공유 링크
- [ ] 사용자 피드백 기반 기능 개선

---

## 참고 자료

- [W3C - WCAG Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- [W3C - WCAG Contrast Enhanced](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)
- [MDN - Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [MDN - localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- [GitHub Pages Documentation](https://docs.github.com/en/pages)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

## 라이선스

이 프로젝트는 MIT License에 따라 배포됩니다.

자세한 내용은 [LICENSE](LICENSE) 파일을 참고해 주세요.

Copyright (c) 2026 cr-rlo

## Developer

**cr-rlo**

- GitHub: https://github.com/cr-rlo
- Repository: https://github.com/cr-rlo/colorchecking
- Live Service: https://cr-rlo.github.io/colorchecking/

---

**ColorCheck — Accessible color combinations for everyone.**