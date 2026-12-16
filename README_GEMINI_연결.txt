외대 한끼 Gemini 연결 버전

포함 파일
- index.html: 기존 웹사이트 화면 및 Gemini 호출 코드
- netlify/functions/recommend.mjs: 서버에서 Gemini API를 호출하는 함수
- netlify.toml: Netlify 배포 설정

중요 보안
- Gemini API 키를 index.html 또는 어떤 공개 파일에도 입력하지 마세요.
- Netlify 사이트 설정의 환경변수에 GEMINI_API_KEY 이름으로 등록합니다.
- 값에는 Google AI Studio에서 발급한 키를 입력합니다.
- 선택 사항: GEMINI_MODEL 환경변수로 모델명을 바꿀 수 있습니다. 기본값은 gemini-3.8-flash입니다.

배포 개요
1. 이 ZIP을 압축 해제합니다.
2. 폴더 전체를 GitHub 새 저장소에 업로드합니다.
3. Netlify에서 Add new project > Import an existing project를 선택하고 GitHub 저장소를 연결합니다.
4. Build command는 비워두고 Publish directory는 . 로 둡니다. netlify.toml이 함수 경로를 설정합니다.
5. 배포 전 또는 후에 Netlify 프로젝트의 Environment variables에 GEMINI_API_KEY를 등록합니다.
6. 환경변수 등록/수정 후 반드시 새 배포를 실행합니다.
7. 배포된 주소에서 조건을 선택하고 '선택 조건으로 추천받기'를 눌러 실제 Gemini 응답을 확인합니다.

주의
- 로컬에서 index.html 파일을 더블클릭해 여는 방식(file://)에서는 Netlify Function이 작동하지 않습니다.
- 반드시 Netlify로 배포한 https 주소에서 테스트해야 합니다.
- 이 ZIP은 Gemini 연결 코드를 포함하지만, 실제 API 키 등록과 배포가 완료되기 전까지 연동 성공 상태는 아닙니다.
- API 사용량/요금 및 사용 가능 모델은 Google AI Studio의 계정 설정을 확인하세요.
