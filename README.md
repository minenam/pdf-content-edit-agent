# 표현활동지 PDF 수정·검토 에이전트

“「달빛 우체국」 1쪽의 ‘까닥’을 ‘까닭’으로 고쳐 주세요.” Codex가 요청을 해석하고, 로컬 프로그램이 학생용·교사용 PDF 후보를 만든다. 담당자는 브라우저에서 실제 지면을 비교하고 승인할 회차를 선택한다.

[발표자료 PPTX · 10쪽](demo/presentation.pptx) · **[시연 영상 보기](demo/walkthrough.mp4)** · [프로젝트 제출서 Ⅰ–Ⅸ](SUBMISSION.md) · [가상 고객 문의](sample/request.txt)

## 직접 확인하기

Node.js 22 이상, Chrome, Poppler의 `pdftotext`와 `pdftoppm`, 한글 글꼴이 필요하다. macOS에서는 기본 설치 위치의 Google Chrome을 사용한다. Linux 등에서 경로가 다르면 `CHROME_PATH`로 실행 파일을 지정한다.

1. `npm ci`로 의존성을 설치하고 `npm test`로 단위 테스트를 실행한다.
2. Codex에서 이 저장소를 열고 [문의 원문](sample/request.txt)을 붙여 넣는다. [작업 지침](AGENTS.md)에 따라 문항을 찾고 후보를 만든다.
3. 채팅에 나온 링크를 열어 학생용·교사용을 전환한다. 쪽 이미지는 실제 PDF에서 추출했다. 이 예제에서는 두 버전 모두 1쪽만 달라진다.
4. 최신 후보를 확인하고 채팅에서 “1차 후보를 승인합니다”라고 입력한다. `output/index.html`에는 승인 시각과 두 PDF의 SHA-256이 남는다. 채팅이나 서버를 다시 열 필요 없이 파일로 열 수 있다.

### Codex 없이 같은 샘플 재생

다음 명령은 가상 문의를 미리 해석한 [수정 입력](sample/edit.json)을 사용한다. PDF와 화면을 확인한 뒤 마지막 명령을 실행한다.

```sh
npm run prepare-review
# 첫 실행 시 output/round-1/review.html 열기
npm run approve -- 1
```

새 후보에는 다음 번호가 붙는다. 각 회차는 샘플 원본을 기준으로 한 단일 필드 수정이다. 승인 명령은 최신 회차인지 확인하고 PDF의 해시를 다시 계산한다. 해시는 파일 식별에 쓰이며 승인자의 신원을 인증하는 기능은 없다.

### 시연 자료

[영상](demo/walkthrough.mp4)은 샘플 프로그램의 실제 결과 화면과 승인 기록을 자막으로 안내한다. [학생용 승인 PDF](demo/student.pdf) · [교사용 승인 PDF](demo/teacher.pdf) · [승인 해시](demo/approval.json)

이 저장소의 코드·활동지·문의는 공개 시연용으로 새로 작성했다. 별도 OpenAI API 키, DB, 클라우드 저장소 없이 샘플을 실행할 수 있다. 결과는 `output/`에 보관하며 재실행 환경에 따라 글꼴이나 PDF 파일 해시가 달라질 수 있다.
