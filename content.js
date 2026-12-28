const repo = "https://github.com/viewspec/viewspec";
const blob = `${repo}/blob/main`;

/** Each example names a pair of files in `examples/`, the words in them that do the work, and the CSS `object-position` of the part of the drawing its card shows. */
export const examples = [
  ["chat", "follow=end", "max(0px, 50%) 50%"],
  ["payments-table", "pin=top", "max(0px, 50%) 50%"],
  ["filter-drawer", "Scroll vertical", "40% 100%"],
  ["carousel", "snap peek", "max(min(-295px, 100% + 120px), 100%) 50%"],
  ["country-search", "width=anchor", "40% 75%"],
  ["contacts", "pin=top", "40% 50%"],
  ["hiding-header", "is scrolled down", "50% 50%"],
  ["task-order", "is dragged", "35% 50%"],
  ["documentation", "comes into view", "min(calc(100% + 190px), 50%) 50%"],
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
    nav: [["#examples", "Examples"], ["#install", "Install"], ["#editors", "Editors"], ["#faq", "FAQ"]],
    hero: {
      title: "Layout and behavior that are hard to explain to an\u00a0AI, written down",
      lead: "One grammar for every platform. Colors and styles stay with your project.",
      start: "Install",
      said: "“Keep Send at the bottom right, inside the field. Let the field grow, but only to six lines. Don’t let Send be pressed while the field is empty.”",
      try: "Type to try it",
      draft: "Add lines here.\nThe field stops at six.",
    },
    examples: {
      title: "A few words instead of a paragraph",
      note: "Select an example to see its two files: <code>.vl</code> for which elements go where and how, <code>.vsp</code> for behavior and function.",
      items: ["Follow new messages", "Keep the table header in place", "Scroll only the choices", "Show one photo at a time", "Match the field’s width", "Keep the letter in place", "Hide the header", "Drag by the handle", "Mark the section being read"],
      alt: "Wireframe:",
      close: "Close",
      more: `<a href="${repo}/tree/main/examples">More examples</a>`,
    },
    platforms: { title: "Write once, build anywhere", items: ["Web", "Phone", "Terminal", "Desktop", "Watch", "Car"], field: "Ask anything" },
    why: {
      title: "Figma, JSDoc, and ViewSpec",
      items: [["Figma", "How it looks"], ["JSDoc", "How the code works"], ["ViewSpec", "What goes where, and how it behaves"]],
      together: "Use them together.",
    },
    install: { title: "Install", human: "Write it yourself", agent: "Let your AI agent write it" },
    guide: {
      title: "Set up your editor",
      lead: "Every editor gives the same completion, error checking, fixes, and formatting.",
      more: "Full guide",
      tabs: [
        {
          name: "VS Code",
          link: `${blob}/editors/vscode/README.md`, english: "",
          steps: [
            ['Install the extension from the <a href="https://marketplace.visualstudio.com/items?itemName=viewspec.viewspec-vscode">Marketplace</a>, or from <a href="https://open-vsx.org/extension/viewspec/viewspec-vscode">Open VSX</a> for editors such as VSCodium. Nothing else is needed.', "code --install-extension viewspec.viewspec-vscode"],
            ["Open an empty <code>.vl</code> file and choose a template from completion.", ""],
            ["On a marked line, press <kbd>Ctrl</kbd> <kbd>.</kbd> (<kbd>Cmd</kbd> <kbd>.</kbd> on a Mac) to fix it.", ""],
          ],
        },
        {
          name: "Neovim",
          link: `${blob}/editors/neovim/README.md`, english: "",
          steps: [
            ["Install the <code>viewspec</code> command. You need Neovim 0.11 or later, Node.js 22 or later, and a C compiler.", "npm install --global @viewspec/cli"],
            ["Add the plugin to lazy.nvim.", "{ 'viewspec/viewspec.nvim', lazy = false }"],
            ["If you see colors but no completion, check the language server.", ":checkhealth vim.lsp"],
          ],
        },
        {
          name: "Zed",
          link: `${blob}/editors/zed/README.md`, english: "",
          steps: [
            ["Install the <code>viewspec</code> command. You need Node.js 22 or later.", "npm install --global @viewspec/cli"],
            ['The extension is not in the Zed registry yet. Install <a href="https://rustup.rs">Rust</a> and clone the repository.', "git clone https://github.com/viewspec/viewspec"],
            ["In Zed, run <strong>zed: install dev extension</strong> and choose the folder <code>editors/zed</code>.", ""],
          ],
        },
        {
          name: "Other editors",
          link: `${blob}/docs/editor-support.md#other-editors`, english: "",
          steps: [
            ["Install the <code>viewspec</code> command. You need Node.js 22 or later.", "npm install --global @viewspec/cli"],
            ["Register the language server. It uses standard input and output.", "viewspec lsp"],
            ["Use the language id <code>viewlayout</code> for <code>.vl</code> and <code>viewspec</code> for <code>.vsp</code>.", ""],
          ],
        },
      ],
    },
    parser: { title: "Build your own tools", lead: "The parser finds mistakes and suggests fixes.", grammar: "Grammar", packages: "npm packages" },
    faq: {
      title: "FAQ",
      items: [
        ["Why not explain it to the AI in words?", "For a simple screen, do that. But what stays, grows, scrolls, or fails takes long sentences that are easy to misread. In ViewSpec, you write each one as a word or a line, then review it and use it again."],
        ["We have Figma. Why ViewSpec?", "Figma shows how a screen looks. ViewSpec holds what is hard to show in a picture alone: what stays in place or scrolls, rules, states, data, and failures, as text next to your code."],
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
    docs: { vl: `${blob}/docs/viewlayout-spec.md`, vsp: `${blob}/docs/viewspec-spec.md` },
    copy: "Copy",
    copied: "Copied the command.",
    copyFailed: "Unable to copy. The command is selected, so copy it yourself.",
  },
  ko: {
    path: "/ko/",
    name: "한국어",
    title: "ViewSpec: AI에게 설명하기 어려운 배치와 동작을 텍스트로 적는 언어",
    description:
      "ViewSpec은 플랫폼과 언어에 상관없이 화면의 명세와 동작을 하나의 문법으로 표현합니다. 코드처럼 검토하고, AI 에이전트에게 구현을 맡기세요.",
    skip: "본문으로 건너뛰기",
    nav: [["#examples", "예시"], ["#install", "설치"], ["#editors", "에디터"], ["#faq", "FAQ"]],
    hero: {
      title: "AI에게 설명하기 어려운 배치와\u00a0동작, 직관적으로 적으세요",
      lead: "플랫폼과 언어에 상관없이 하나의 문법으로. 색과 스타일은 프로젝트가 정합니다.",
      start: "설치하기",
      said: "“전송 버튼은 입력창 안 오른쪽 아래에 고정해 줘. 입력창은 여섯\u00a0줄까지만 커지게. 입력창이 비어 있으면 전송은 못\u00a0누르게.”",
      try: "직접 입력해 보세요",
      draft: "줄을 추가해 보세요.\n여섯 줄에서 멈춥니다.",
    },
    examples: {
      title: "긴 설명 대신 몇 단어",
      note: "예시를 선택하면 파일 두 개가 열립니다. <code>.vl</code>에는 어떤 요소를 어디에 어떻게 배치할지, <code>.vsp</code>에는 동작과 기능을 적습니다.",
      items: ["새 메시지 따라가기", "표 머리글 고정하기", "선택 항목만 스크롤하기", "사진 한 장씩 넘기기", "입력창과 너비 맞추기", "첫 글자 고정하기", "머리글 숨기기", "손잡이로 옮기기", "읽는 위치 표시하기"],
      alt: "와이어프레임:",
      close: "닫기",
      more: `<a href="${repo}/tree/main/examples">예시 더 보기</a>`,
    },
    platforms: { title: "한 번 적고, 어디서나 구현", items: ["웹", "휴대폰", "터미널", "데스크톱", "워치", "자동차"], field: "무엇이든 물어보세요" },
    why: {
      title: "Figma, JSDoc, 그리고 ViewSpec",
      items: [["Figma", "어떻게 보이는지"], ["JSDoc", "코드가 어떻게 동작하는지"], ["ViewSpec", "무엇을 어디에\u00a0두고, 어떻게\u00a0동작하는지"]],
      together: "함께 쓰세요.",
    },
    install: { title: "설치", human: "직접 적기", agent: "AI 에이전트에게 맡기기" },
    guide: {
      title: "에디터 연동하기",
      lead: "어느 에디터에서든 자동완성, 오류 표시, 수정 제안, 포맷을 똑같이 쓸 수 있습니다.",
      more: "전체 안내",
      tabs: [
        {
          name: "VS Code",
          link: `${blob}/editors/vscode/README.md`, english: " (영어)",
          steps: [
            ['<a href="https://marketplace.visualstudio.com/items?itemName=viewspec.viewspec-vscode">Marketplace</a>에서 확장을 설치하세요. VSCodium 같은 에디터는 <a href="https://open-vsx.org/extension/viewspec/viewspec-vscode">Open VSX</a>에서 설치합니다. 다른 준비는 필요 없습니다.', "code --install-extension viewspec.viewspec-vscode"],
            ["빈 <code>.vl</code> 파일을 열고 자동완성에서 템플릿을 고르세요.", ""],
            ["오류가 표시된 줄에서 <kbd>Ctrl</kbd> <kbd>.</kbd>(Mac은 <kbd>Cmd</kbd> <kbd>.</kbd>)을 누르면 고칠 수 있습니다.", ""],
          ],
        },
        {
          name: "Neovim",
          link: `${blob}/editors/neovim/README.md`, english: " (영어)",
          steps: [
            ["<code>viewspec</code> 명령을 설치하세요. Neovim 0.11 이상, Node.js 22 이상, C 컴파일러가 필요합니다.", "npm install --global @viewspec/cli"],
            ["lazy.nvim에 플러그인을 추가하세요.", "{ 'viewspec/viewspec.nvim', lazy = false }"],
            ["색은 보이는데 자동완성이 안 되면 언어 서버를 점검하세요.", ":checkhealth vim.lsp"],
          ],
        },
        {
          name: "Zed",
          link: `${blob}/editors/zed/README.md`, english: " (영어)",
          steps: [
            ["<code>viewspec</code> 명령을 설치하세요. Node.js 22 이상이 필요합니다.", "npm install --global @viewspec/cli"],
            ['아직 Zed 확장 목록에 없습니다. <a href="https://rustup.rs">Rust</a>를 설치하고 저장소를 복제하세요.', "git clone https://github.com/viewspec/viewspec"],
            ["Zed에서 <strong>zed: install dev extension</strong>을 실행하고 <code>editors/zed</code> 폴더를 고르세요.", ""],
          ],
        },
        {
          name: "다른 에디터",
          link: `${blob}/docs/ko/editor-support.md#다른-에디터`, english: "",
          steps: [
            ["<code>viewspec</code> 명령을 설치하세요. Node.js 22 이상이 필요합니다.", "npm install --global @viewspec/cli"],
            ["언어 서버를 등록하세요. 표준 입출력으로 통신합니다.", "viewspec lsp"],
            ["언어 ID는 <code>.vl</code>에 <code>viewlayout</code>, <code>.vsp</code>에 <code>viewspec</code>을 씁니다.", ""],
          ],
        },
      ],
    },
    parser: { title: "나만의 도구 만들기", lead: "파서가 실수를 찾고 고치는 방법을 제안합니다.", grammar: "문법", packages: "npm 패키지" },
    faq: {
      title: "FAQ",
      items: [
        ["AI에게 그냥 말로 하면 안 되나요?", "간단한 화면은 말로도 충분합니다. 하지만 무엇이 고정되고, 커지고, 스크롤되고, 실패하는지 말로 하면 길고 모호해집니다. ViewSpec에서는 한 단어나 한 줄로 적어 검토하고, 다시 쓸 수 있습니다."],
        ["Figma가 있는데 왜 필요한가요?", "Figma는 화면의 모양을 보여 줍니다. ViewSpec에는 무엇이 고정되고 스크롤되는지, 규칙, 상태, 데이터, 실패처럼 그림만으로 보여 주기 어려운 것을 코드 옆에 텍스트로 적습니다."],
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
    docs: { vl: `${blob}/docs/ko/viewlayout-spec.md`, vsp: `${blob}/docs/ko/viewspec-spec.md` },
    copy: "복사",
    copied: "명령을 복사했습니다.",
    copyFailed: "복사하지 못했습니다. 명령을 선택해 두었으니 직접 복사하세요.",
  },
};
