const repo = "https://github.com/viewspec/viewspec";
const blob = `${repo}/blob/main`;

/** Each example names a pair of files in `examples/` and the words in them that do the work. */
export const examples = [
  ["chat", "follow=end"],
  ["payments-table", "pin=top"],
  ["filter-drawer", "Scroll vertical"],
  ["carousel", "snap peek"],
  ["country-search", "width=anchor"],
  ["contacts", "pin=top"],
  ["hiding-header", "is scrolled down"],
  ["task-order", "is dragged"],
  ["documentation", "comes into view"],
];

/** The page in both languages. */
export const content = {
  en: {
    path: "/",
    name: "English",
    title: "ViewSpec: describe UI in plain text for people and AI agents",
    description:
      "ViewSpec describes what a screen shows and what it does in one plain-text grammar, for every platform and language. Review it like code, then let an AI agent build it.",
    skip: "Skip to content",
    nav: [["#examples", "Examples"], ["#install", "Install"], ["#faq", "FAQ"]],
    hero: {
      title: "The UI that is hard to explain to an\u00a0AI, written down",
      lead: "One grammar for what a screen shows and does, on every platform.",
      start: "Install",
      said: "“Keep Send at the bottom right, inside the field. Let the field grow, but only to six lines.”",
      try: "Type to try it",
      draft: "Add lines here.\nThe field stops at six.",
    },
    examples: {
      title: "A few words instead of a paragraph",
      note: "Select an example to see its two files: <code>.vl</code> for what the screen shows, <code>.vsp</code> for what it does.",
      items: ["Follow new messages", "Keep the table header in place", "Scroll only the choices", "Show one photo at a time", "Match the field’s width", "Keep the letter in place", "Hide the header", "Drag by the handle", "Mark the section being read"],
      alt: "Wireframe:",
      close: "Close",
      more: `<a href="${repo}/tree/main/examples">More examples</a>`,
    },
    platforms: { title: "Write once, build anywhere", items: ["Web", "Phone", "Terminal"], field: "Ask anything" },
    why: {
      title: "Figma, JSDoc, and ViewSpec",
      items: [["Figma", "How it looks"], ["JSDoc", "How the code works"], ["ViewSpec", "What the screen shows and does"]],
      together: "Use them together.",
    },
    install: { title: "Install", human: "Write it yourself", agent: "Let your AI agent write it", editors: "Editors", other: "Other editors" },
    parser: { title: "Build your own tools", lead: "The parser finds mistakes and suggests fixes.", grammar: "Grammar", packages: "npm packages" },
    faq: {
      title: "FAQ",
      items: [
        ["Why not explain it to the AI in words?", "For a simple screen, do that. But what stays, grows, scrolls, or fails takes long sentences that are easy to misread. In ViewSpec, you write each one as a word or a line, then review it and use it again."],
        ["We have Figma. Why ViewSpec?", "Figma shows how a screen looks. ViewSpec holds what a picture cannot show by itself: rules, states, data, and failures, as text next to your code."],
        ["We have JSDoc. Why ViewSpec?", "JSDoc describes JavaScript and TypeScript code that already exists. ViewSpec describes the screen before the code, whether you build it in Swift, Kotlin, or Dart."],
        ["Does it generate code?", "No. You or your AI agent build the screen with your own framework. It is like Terraform for UI: declare, review, then build."],
        ["Do I have to learn the grammar?", "Not to start. Describe the screen to an agent that has the skill, or let your editor suggest the words."],
        ["What if it cannot express my UI?", `Under <code>when</code> in the <code>.vsp</code> file, start a line with <code>do</code> and say what happens in your own words. Then <a href="${repo}/issues/new/choose">report what is missing</a> so the language can improve.`],
        ["Is it ready?", "The first version came out in December 2026. The tools work today, but the languages can still change. It is free under the MIT license."],
      ],
    },
    links: [
      [repo, "GitHub"],
      [`${blob}/docs/community/contributing.md`, "Contribute"],
      [`${blob}/.github/CODE_OF_CONDUCT.md`, "Code of conduct"],
      [`${blob}/docs/community/security.md`, "Security"],
      [`${blob}/CHANGELOG.md`, "Changelog"],
    ],
    docs: { editors: `${blob}/docs/editor-support.md#other-editors`, zed: `${blob}/editors/zed/README.md`, vl: `${blob}/docs/viewlayout-spec.md`, vsp: `${blob}/docs/viewspec-spec.md` },
    copy: "Copy",
    copied: "Copied the command.",
    copyFailed: "Unable to copy. The command is selected, so copy it yourself.",
  },
  ko: {
    path: "/ko/",
    name: "한국어",
    title: "ViewSpec: AI에게 설명하기 어려운 UI를 텍스트로 적는 언어",
    description:
      "ViewSpec은 플랫폼과 언어에 상관없이 화면의 명세와 동작을 하나의 문법으로 표현합니다. 코드처럼 검토하고, AI 에이전트에게 구현을 맡기세요.",
    skip: "본문으로 건너뛰기",
    nav: [["#examples", "예시"], ["#install", "설치"], ["#faq", "FAQ"]],
    hero: {
      title: "AI에게 설명하기 어려운\u00a0UI, 직관적으로 적으세요",
      lead: "플랫폼과 언어에 상관없이, 명세와 동작을 하나의 문법으로.",
      start: "설치하기",
      said: "“전송 버튼은 입력창 안 오른쪽 아래에 고정해 줘. 입력창은 여섯 줄까지만 커지게.”",
      try: "직접 입력해 보세요",
      draft: "줄을 추가해 보세요.\n여섯 줄에서 멈춥니다.",
    },
    examples: {
      title: "긴 설명 대신 몇 단어",
      note: "예시를 선택하면 파일 두 개가 열립니다. <code>.vl</code>에는 화면이 보여 주는 것을, <code>.vsp</code>에는 화면이 하는 일을 적습니다.",
      items: ["새 메시지 따라가기", "표 머리글 고정하기", "선택 항목만 스크롤하기", "사진 한 장씩 넘기기", "입력창과 너비 맞추기", "첫 글자 고정하기", "머리글 숨기기", "손잡이로 옮기기", "읽는 위치 표시하기"],
      alt: "와이어프레임:",
      close: "닫기",
      more: `<a href="${repo}/tree/main/examples">예시 더 보기</a>`,
    },
    platforms: { title: "한 번 적고, 어디서나 구현", items: ["웹", "휴대폰", "터미널"], field: "무엇이든 물어보세요" },
    why: {
      title: "Figma, JSDoc, 그리고 ViewSpec",
      items: [["Figma", "어떻게 보이는지"], ["JSDoc", "코드가 어떻게 동작하는지"], ["ViewSpec", "화면이 보여\u00a0주는\u00a0것과 하는\u00a0일"]],
      together: "함께 쓰세요.",
    },
    install: { title: "설치", human: "직접 적기", agent: "AI 에이전트에게 맡기기", editors: "에디터", other: "다른 에디터" },
    parser: { title: "나만의 도구 만들기", lead: "파서가 실수를 찾고 고치는 방법을 제안합니다.", grammar: "문법", packages: "npm 패키지" },
    faq: {
      title: "FAQ",
      items: [
        ["AI에게 그냥 말로 하면 안 되나요?", "간단한 화면은 말로도 충분합니다. 하지만 무엇이 고정되고, 커지고, 스크롤되고, 실패하는지 말로 하면 길고 모호해집니다. ViewSpec에서는 한 단어나 한 줄로 적어 검토하고, 다시 쓸 수 있습니다."],
        ["Figma가 있는데 왜 필요한가요?", "Figma는 화면의 모양을 보여 줍니다. ViewSpec에는 규칙, 상태, 데이터, 실패처럼 그림만으로 보여 주기 어려운 것을 코드 옆에 텍스트로 적습니다."],
        ["JSDoc이 있는데 왜 필요한가요?", "JSDoc은 이미 있는 JavaScript와 TypeScript 코드를 설명합니다. ViewSpec은 코드보다 먼저 화면을 설명하고, Swift, Kotlin, Dart 중 무엇으로 만들어도 그대로 씁니다."],
        ["코드를 만들어 주나요?", "아니요. 구현은 사람이나 AI 에이전트가 프로젝트의 프레임워크로 합니다. UI를 위한 Terraform처럼 선언하고, 검토하고, 구현합니다."],
        ["문법을 배워야 하나요?", "시작할 때는 필요 없습니다. 스킬을 설치한 에이전트에게 화면을 설명하거나, 에디터가 제안하는 단어를 고르세요."],
        ["표현할 수 없는 UI가 있으면요?", `<code>.vsp</code> 파일의 <code>when</code> 아래에 <code>do</code>로 시작하는 줄을 쓰고, 일어나는 일을 자유롭게 적으세요. 그리고 <a href="${repo}/issues/new/choose">빠진 표현을 알려 주시면</a> 언어를 고치는 데 반영하겠습니다.`],
        ["지금 써도 되나요?", "첫 버전은 2026년 12월에 나왔습니다. 도구는 지금 동작하지만 언어는 아직 바뀔 수 있습니다. MIT 라이선스로 무료입니다."],
      ],
    },
    links: [
      [repo, "GitHub"],
      [`${blob}/docs/ko/community/contributing.md`, "기여하기"],
      [`${blob}/docs/ko/community/code-of-conduct.md`, "행동 강령"],
      [`${blob}/docs/ko/community/security.md`, "보안"],
      [`${blob}/CHANGELOG.md`, "변경 기록"],
    ],
    docs: { editors: `${blob}/docs/ko/editor-support.md`, zed: `${blob}/docs/ko/editor-support.md`, vl: `${blob}/docs/ko/viewlayout-spec.md`, vsp: `${blob}/docs/ko/viewspec-spec.md` },
    copy: "복사",
    copied: "명령을 복사했습니다.",
    copyFailed: "복사하지 못했습니다. 명령을 선택해 두었으니 직접 복사하세요.",
  },
};
