# GitHub Pages 배포 안내

이 프로젝트는 정적 사이트이므로 별도 백엔드 서비스 없이 배포할 수 있습니다.

## 1. 업로드 전

- 기존 팔레트는 기존 사이트에서 JSON으로 백업합니다.
- LICENSE의 저작권자 이름을 본인의 공개 이름 또는 사용할 GitHub 닉네임으로 확인합니다.
- 개인 팔레트 백업 파일, API 키, 환경변수, 개인 자료는 저장소에 포함하지 않습니다.
- 출시 점검표를 이용해 브라우저에서 UI 기능을 확인합니다.

## 2. 저장소 및 코드 관리

기존 공개 저장소: [cr-rlo/colorchecking](https://github.com/cr-rlo/colorchecking).

기존 프로젝트를 로컬로 가져오려면:

```sh
git clone https://github.com/cr-rlo/colorchecking.git
cd colorchecking
```

변경 사항을 확인한 후 커밋합니다.

```sh
git status
git add .
git commit -m "Update ColorCheck"
git push origin main
```

커밋 이메일 공개 여부는 GitHub 설정에서 확인하세요. 개인 팔레트 백업 파일과 비밀 정보는 커밋하지 않습니다.

## 4. Pages 활성화

저장소 Settings → Pages → Build and deployment에서 Deploy from a branch를 선택합니다. 브랜치는 main, 폴더는 /(root)를 선택해 Save를 누릅니다. 배포가 성공하면 Pages 화면에서 표시된 실제 주소를 확인합니다.

예상 주소 형식: https://cr-rlo.github.io/colorchecking/

예상 주소는 아직 실제 배포 주소가 아닙니다. 실제 주소 확인 후 README에 서비스 링크를 추가해 주세요.

## 5. 출시 이후

- Actions 탭에서 자동 테스트 성공 여부와 Pages 배포 상태 확인
- 실제 공개 주소에서 브라우저/모바일 점검표 실행
- 로컬에서 내보낸 팔레트 JSON 가져오기
- README에 배포 URL과 실제 서비스 화면 이미지 추가(선택)
- 모든 점검이 끝난 후 v1.0.0 태그 및 GitHub Release 작성

공식 문서: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
