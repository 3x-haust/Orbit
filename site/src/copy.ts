import type { IconName } from "./icons";

export const GITHUB = "https://github.com/3x-haust/Orbit";
export const DOWNLOAD = `${GITHUB}/releases/latest`;
export const FILM = { ko: `${GITHUB}/raw/main/docs/promo/orbit-promo-16x9-ko.mp4`, en: `${GITHUB}/raw/main/docs/promo/orbit-promo-16x9-en.mp4` };

type T = [string, string];

export const ringSlots: { icon: IconName; label: T; keys?: string[] }[] = [
  { icon: "area", label: ["영역 캡처", "Capture Area"], keys: ["⌥", "⇧", "4"] },
  { icon: "clipboard", label: ["클립보드 기록", "Clipboard"], keys: ["⇧", "⌘", "V"] },
  { icon: "search", label: ["런처", "Launcher"], keys: ["⌥", "Space"] },
  { icon: "half", label: ["왼쪽 반", "Left Half"], keys: ["⌃", "⌥", "←"] },
  { icon: "translate", label: ["번역", "Translate"], keys: ["⌘C", "⌘C"] },
  { icon: "spell", label: ["맞춤법", "Spell Check"], keys: ["⌥", "⇧", "K"] },
  { icon: "picker", label: ["색 추출", "Pick Color"], keys: ["⌥", "⇧", "C"] },
  { icon: "awake", label: ["잠자기 방지", "Keep Awake"] },
];

export const keys: { keys: string[]; title: T; body: T }[] = [
  {
    keys: ["⌃", "⌥", "Space"],
    title: ["Orbit 링", "Orbit Ring"],
    body: [
      "포인터 주변에 링이 열려요. 마우스 가운데 버튼을 눌러도 돼요. 칸은 3~12개, 프리셋도 있고 끌어서 바꿔요.",
      "A ring opens around your pointer. The middle mouse button works too. 3–12 slots, presets, drag to rearrange.",
    ],
  },
  {
    keys: ["⌥", "Space"],
    title: ["런처", "Launcher"],
    body: [
      "앱, 열린 창, 앞에 있는 앱의 메뉴, 파일, 계산기, 단위·환율, 클립보드, 스니펫까지 검색창 하나에서 찾아요.",
      "Apps, open windows, the front app's menu commands, files, calculator, units, currency, clipboard and snippets, from one search field.",
    ],
  },
  {
    keys: ["⌘C", "⌘C"],
    title: ["번역", "Translate"],
    body: [
      "아무 앱에서나 두 번 복사하면 번역돼요. Google, DeepL(내 키), Apple 중에서 고르고 언어는 알아서 알아내요.",
      "Copy twice in any app. Google, DeepL (your key) or Apple, with automatic language detection.",
    ],
  },
  {
    keys: ["⌥", "⇧", "K"],
    title: ["맞춤법", "Spell check"],
    body: [
      "글자를 고르고 누르면 맞춤법과 띄어쓰기를 고쳐서 그 자리에서 바꿔요. 다음·네이버 검사기나 기기 안의 Apple Intelligence로요.",
      "Select text and fix Korean spelling and spacing in place, with the Daum or Naver checker (opt-in) or on-device Apple Intelligence.",
    ],
  },
];

export type Feature = { id: string; title: T; body: T };

export const features: Feature[] = [
  {
    id: "capture",
    title: ["캡처", "Capture"],
    body: [
      "영역·창·전체·타이머·스크롤 캡처. 빨리 스크롤해도 따라가요. 화살표·블러·돋보기·자 편집기, 화면 글자 인식, 캡처를 화면에 고정하는 것까지요.",
      "Area, window, full screen, timed and scrolling captures that keep up with fast scrolls. An editor with arrows, blur, magnifier and ruler, OCR, and captures pinned on screen.",
    ],
  },
  {
    id: "windows",
    title: ["창 정리", "Windows"],
    body: [
      "반쪽·삼분할·사분할·가운데·최대화를 키보드로. 스테이지 매니저, 독, 여러 모니터를 알아서 피해요.",
      "Halves, thirds, quarters, center and maximize from the keyboard, aware of Stage Manager, the Dock and multiple displays.",
    ],
  },
  {
    id: "menubar",
    title: ["메뉴 막대", "Menu bar"],
    body: [
      "아이콘을 진짜로 숨겨요. « 버튼도 없어요. 필요할 때 하나만 꺼내 쓰고, 메뉴 막대 달력도 띄워요.",
      "Hides icons for real, with no « chevron. Bring one back when you need it, and add a menu bar calendar.",
    ],
  },
  {
    id: "translate",
    title: ["번역", "Translate"],
    body: [
      "⌘C를 두 번 누르면 바로 옆에 번역이 떠요. 번역 엔진은 Google, DeepL, Apple 중에서 골라요.",
      "Press ⌘C twice and the translation appears right there. Pick Google, DeepL or Apple as the engine.",
    ],
  },
  {
    id: "sound",
    title: ["사운드", "Sound"],
    body: ["앱마다 음량과 EQ를 따로 맞추고, 전체 소리에도 EQ를 걸어요.", "Per-app volume and EQ, plus a system-wide EQ."],
  },
  {
    id: "system",
    title: ["시스템", "System"],
    body: [
      "CPU·메모리·GPU·디스크·네트워크·배터리·온도·팬. 카드를 누르면 프로세스별로 자세히 보여요.",
      "CPU, memory, GPU, disk, network, battery, temperatures and fans. Tap a card for a per-process breakdown.",
    ],
  },
  {
    id: "awake",
    title: ["잠자기 방지", "Keep awake"],
    body: [
      "몇 시간 동안, 몇 시까지, 어떤 앱이 켜져 있는 동안 맥을 깨워 둬요. 덮개를 닫아도요.",
      "Keep the Mac awake for a while, until a time or while an app runs, even with the lid closed.",
    ],
  },
  {
    id: "displays",
    title: ["디스플레이", "Displays"],
    body: [
      "외장 모니터 밝기와 음량을 DDC로 조절하고, macOS와 같은 모양으로 표시해요.",
      "Brightness and volume for external monitors over DDC, with native-style HUDs.",
    ],
  },
];

export const groups: { title: T; items: [T, T][] }[] = [
  {
    title: ["기본", "Essentials"],
    items: [
      [["Orbit 링", "Orbit Ring"], ["포인터 주변에 열리는 링. 3~12칸, 프리셋, 끌어서 편집.", "Opens around your pointer. 3–12 slots, presets, drag to edit."]],
      [["런처", "Launcher"], ["앱·창·메뉴·파일·계산기를 검색창 하나에서.", "Apps, windows, menus, files and math in one field."]],
      [["캡처", "Capture"], ["스크롤 캡처, 클릭이 보이는 화면 녹화, 편집기.", "Scrolling capture, recording with clicks, an editor."]],
      [["클립보드", "Clipboard"], ["글자·이미지·파일·색 기록을 검색해서 붙여 넣기.", "Search text, images, files and colors you copied."]],
      [["창 정리", "Windows"], ["반쪽·삼분할·사분할을 키보드로.", "Halves, thirds and quarters from the keyboard."]],
      [["번역", "Translate"], ["⌘C 두 번. Google, DeepL, Apple.", "⌘C twice. Google, DeepL or Apple."]],
      [["맞춤법", "Spell Check"], ["⌥⇧K로 맞춤법과 띄어쓰기를 그 자리에서.", "⌥⇧K fixes Korean spelling in place."]],
      [["스니펫", "Snippets"], ["줄임말을 치면 전체 문장으로.", "Type an abbreviation, get the full text."]],
      [["비밀번호", "Passwords"], ["종단간 암호화 보관함과 Touch ID.", "An end-to-end encrypted vault with Touch ID."]],
    ],
  },
  {
    title: ["유틸리티", "Utilities"],
    items: [
      [["사운드", "Sound"], ["앱별 음량과 EQ.", "Per-app volume and EQ."]],
      [["노치", "Notch"], ["음악·캘린더·AI 사용량 위젯, 타이머, 파일 선반.", "Music, calendar and AI usage widgets, timers, a shelf."]],
      [["지금 재생 중", "Now Playing"], ["앨범 아트와 함께 조작, 곡이 바뀌면 배너.", "Controls with album art and a banner on song change."]],
      [["입력", "Input"], ["한/영 자동 전환, 마우스·트랙패드 스크롤 방향 따로.", "Auto 한/영 switching, separate scroll directions."]],
      [["잠자기 방지", "Keep Awake"], ["시간·시각·앱 기준으로, 덮개를 닫아도.", "By time or app, even with the lid closed."]],
      [["메뉴 막대", "Menu Bar"], ["아이콘을 진짜로 숨기고 달력도.", "Hides icons for real, plus a calendar."]],
      [["핫 코너", "Hot Corners"], ["모서리마다 원하는 동작.", "Any action on any corner."]],
      [["제스처", "Gestures"], ["손가락 탭·스와이프, 마우스 버튼, ⌘⌘로 무엇이든.", "Taps, swipes, mouse buttons and ⌘⌘ run anything."]],
      [["러너", "Runner"], ["메뉴 막대의 작은 CPU 애니메이션.", "A tiny animated CPU meter in the menu bar."]],
      [["얼굴로 잠금 해제", "Face Unlock"], ["macOS 암호 창을 얼굴로.", "Fill macOS password prompts with your face."]],
      [["선반", "Shelf"], ["노치나 화면 가장자리의 파일 놓는 곳.", "A drop zone at the notch or screen edge."]],
    ],
  },
  {
    title: ["Mac", "Mac"],
    items: [
      [["앱", "Apps"], ["모든 앱을 카테고리별 격자로.", "Every app in a searchable grid."]],
      [["시스템", "System"], ["CPU부터 팬까지, 프로세스별로.", "CPU to fans, per process."]],
      [["디스플레이", "Displays"], ["외장 모니터 밝기·음량(DDC).", "External monitor brightness and volume (DDC)."]],
      [["배터리", "Battery"], ["충전 한도와 유지 모드.", "Charge limit and sailing mode."]],
      [["저장 공간", "Storage"], ["지워도 되는 것만 정리, 앱은 남은 파일까지.", "Clean only what's safe; apps with leftovers."]],
      [["압축", "Archives"], ["Zip, 7z. 윈도우에서도 이름이 안 깨져요.", "Zip, 7z, with names that survive Windows."]],
      [["파일 도구", "File Tools"], ["끌면서 ⇧를 누르면 변환·자르기·압축.", "Hold ⇧ while dragging to convert, crop or compress."]],
    ],
  },
];

export const permissions: [T, T][] = [
  [["손쉬운 사용", "Accessibility"], ["창 정리, 단축키, 링, 스니펫, 메뉴 막대", "Windows, shortcuts, the ring, snippets, menu bar"]],
  [["화면 기록", "Screen Recording"], ["캡처, 녹화, 색 추출", "Capture, recording, color picker"]],
  [["전체 디스크 접근", "Full Disk Access"], ["메뉴 막대 아이콘 숨기기, 저장 공간 분석", "Hiding menu bar icons, storage analysis"]],
  [["카메라", "Camera"], ["얼굴로 잠금 해제(기기 안에서만)", "Face Unlock, on device only"]],
];
