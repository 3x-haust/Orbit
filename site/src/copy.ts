import type { IconName } from "./icons";

export const GITHUB = "https://github.com/3x-haust/Orbit";
export const DOWNLOAD = `${GITHUB}/releases/latest`;
export const FILM = { ko: `${GITHUB}/raw/main/docs/promo/orbit-promo-16x9-ko.mp4`, en: `${GITHUB}/raw/main/docs/promo/orbit-promo-16x9-en.mp4` };

type T = [string, string];

export const ringSlots: { icon: IconName; label: T; keys?: string[]; body: T }[] = [
  { icon: "area", label: ["영역 캡처", "Capture Area"], keys: ["⌥", "⇧", "4"], body: ["고른 영역만 찍어요. ⇧를 누르면 비율이 고정돼요.", "Grab just the area you drag. Hold ⇧ to lock the ratio."] },
  { icon: "clipboard", label: ["클립보드 기록", "Clipboard"], keys: ["⇧", "⌘", "V"], body: ["예전에 복사한 글자, 이미지, 파일을 다시 붙여요.", "Paste anything you copied earlier."] },
  { icon: "search", label: ["런처", "Launcher"], keys: ["⌥", "Space"], body: ["앱, 창, 메뉴, 파일을 검색창 하나에서 찾아요.", "Find apps, windows, menus and files from one field."] },
  { icon: "half", label: ["왼쪽 반", "Left Half"], keys: ["⌃", "⌥", "←"], body: ["앞에 있는 창을 화면 왼쪽 반으로 보내요.", "Send the front window to the left half."] },
  { icon: "translate", label: ["번역", "Translate"], keys: ["⌘C", "⌘C"], body: ["아무 앱에서나 ⌘C를 두 번 누르면 번역돼요.", "Press ⌘C twice in any app to translate."] },
  { icon: "spell", label: ["맞춤법", "Spell Check"], keys: ["⌥", "⇧", "K"], body: ["고른 글자의 맞춤법과 띄어쓰기를 그 자리에서 고쳐요.", "Fix Korean spelling and spacing in place."] },
  { icon: "picker", label: ["색 추출", "Pick Color"], keys: ["⌥", "⇧", "C"], body: ["화면 아무 곳에서 색을 뽑아요.", "Pick a color from anywhere on screen."] },
  { icon: "awake", label: ["잠자기 방지", "Keep Awake"], body: ["맥이 잠들지 않게 깨워 둬요. 덮개를 닫아도요.", "Keep the Mac awake, even with the lid closed."] },
];

export const keys: { keys: string[]; title: T; body: T }[] = [
  {
    keys: ["⌃", "⌥", "Space"],
    title: ["Orbit 링", "Orbit Ring"],
    body: [
      "포인터 옆에 링이 열려요. 마우스 가운데 버튼을 눌러도 돼요. 칸은 3개에서 12개까지 두고, 끌어서 바꿔요.",
      "A ring opens right at your pointer. The middle mouse button works too. Keep 3 to 12 slots and drag them around.",
    ],
  },
  {
    keys: ["⌥", "Space"],
    title: ["런처", "Launcher"],
    body: [
      "앱, 열린 창, 앞에 있는 앱의 메뉴, 파일을 검색창 하나에서 찾아요. 계산이랑 환율도 여기서 해요.",
      "Find apps, open windows, the front app's menu items and files from one field. Math and currency too.",
    ],
  },
  {
    keys: ["⌘C", "⌘C"],
    title: ["번역", "Translate"],
    body: [
      "아무 앱에서나 ⌘C를 두 번 누르면 번역돼요. Google, DeepL, Apple 중에서 골라 써요.",
      "Press ⌘C twice in any app to translate. Use Google, DeepL or Apple.",
    ],
  },
  {
    keys: ["⌥", "⇧", "K"],
    title: ["맞춤법", "Spell check"],
    body: [
      "글자를 고르고 ⌥⇧K를 누르면 맞춤법과 띄어쓰기를 고쳐서 그 자리에 바로 넣어요.",
      "Select Korean text, press ⌥⇧K, and the fixed spelling and spacing replace it in place.",
    ],
  },
];

export type Feature = { id: string; icon: IconName; keys?: string[]; title: T; body: T };

export const features: Feature[] = [
  {
    id: "capture",
    icon: "area", keys: ["⌥", "⇧", "4"],
    title: ["캡처", "Capture"],
    body: [
      "영역, 창, 전체 화면을 찍어요. 긴 페이지는 스크롤하면서 찍고, 찍은 다음 화살표나 블러를 넣어요.",
      "Grab an area, a window or the whole screen. Scroll a long page while it captures, then add arrows or blur.",
    ],
  },
  {
    id: "windows",
    icon: "half", keys: ["⌃", "⌥", "←"],
    title: ["창 정리", "Windows"],
    body: [
      "⌃⌥←를 누르면 창이 왼쪽 반으로 가요. 3분할, 4분할, 가운데, 최대화도 키보드로 해요.",
      "Press ⌃⌥← and the window snaps to the left half. Thirds, quarters, center and full size work the same way.",
    ],
  },
  {
    id: "menubar",
    icon: "menubar",
    title: ["메뉴 막대", "Menu bar"],
    body: [
      "메뉴 막대 아이콘을 진짜로 숨겨요. « 버튼도 안 남아요. 필요할 때 하나만 꺼내 쓰면 돼요.",
      "Hide menu bar icons for real, with no « left behind. Bring one back when you need it.",
    ],
  },
  {
    id: "translate",
    icon: "translate", keys: ["⌘C", "⌘C"],
    title: ["번역", "Translate"],
    body: [
      "읽다가 막히면 ⌘C를 두 번 누르세요. 언어는 알아서 알아보고 번역해요.",
      "When a sentence stops you, press ⌘C twice. Orbit works out the language and translates it.",
    ],
  },
  {
    id: "sound",
    icon: "sound",
    title: ["사운드", "Sound"],
    body: [
      "앱마다 소리 크기를 따로 맞춰요. 음악은 크게, 회의 앱은 작게요. EQ도 앱마다 걸어요.",
      "Set the volume per app: music up, meeting app down. EQ works per app too.",
    ],
  },
  {
    id: "system",
    icon: "system",
    title: ["시스템", "System"],
    body: [
      "CPU, 메모리, 온도, 팬을 한 화면에서 봐요. 카드를 누르면 어느 앱이 쓰고 있는지 나와요.",
      "See CPU, memory, temperature and fans on one screen. Tap a card to see which app is using it.",
    ],
  },
  {
    id: "awake",
    icon: "awake",
    title: ["잠자기 방지", "Keep awake"],
    body: [
      "긴 다운로드나 발표 중에 맥이 잠들지 않게 해요. 시간이나 앱 기준으로 정하고, 덮개를 닫아도 돼요.",
      "Keep the Mac up through a long download or a talk. Set it by time or by app, even with the lid closed.",
    ],
  },
  {
    id: "displays",
    icon: "display",
    title: ["디스플레이", "Displays"],
    body: [
      "외장 모니터 밝기와 소리를 맥에서 바로 바꿔요. 모니터 뒤 버튼을 더듬지 않아도 돼요.",
      "Change an external monitor's brightness and volume from the Mac. Leave the buttons on the back alone.",
    ],
  },
];

export const groups: { title: T; items: [T, T][] }[] = [
  {
    title: ["기본", "Essentials"],
    items: [
      [["Orbit 링", "Orbit Ring"], ["포인터 옆에 링이 열려요. 칸은 3~12개예요.", "A ring at your pointer, with 3 to 12 slots."]],
      [["런처", "Launcher"], ["⌥Space로 앱, 창, 메뉴, 파일을 찾아요.", "⌥Space finds apps, windows, menus and files."]],
      [["캡처", "Capture"], ["스크롤 캡처도, 클릭이 보이는 녹화도 돼요.", "Scrolling captures and recordings that show clicks."]],
      [["클립보드", "Clipboard"], ["예전에 복사한 글자, 이미지, 파일을 다시 붙여요.", "Paste anything you copied earlier."]],
      [["창 정리", "Windows"], ["키보드로 창을 반, 3분의 1, 4분의 1로 나눠요.", "Snap windows to halves, thirds and quarters."]],
      [["번역", "Translate"], ["⌘C를 두 번 누르면 번역돼요.", "Copy twice to translate."]],
      [["맞춤법", "Spell Check"], ["⌥⇧K로 맞춤법과 띄어쓰기를 고쳐요.", "⌥⇧K fixes Korean spelling and spacing."]],
      [["스니펫", "Snippets"], ["줄임말을 치면 긴 문장으로 바뀌어요.", "Type a short code, get the full text."]],
      [["비밀번호", "Passwords"], ["암호화한 보관함을 Touch ID로 열어요.", "An encrypted vault you open with Touch ID."]],
    ],
  },
  {
    title: ["유틸리티", "Utilities"],
    items: [
      [["사운드", "Sound"], ["앱마다 소리 크기와 EQ를 따로 맞춰요.", "Volume and EQ for each app."]],
      [["노치", "Notch"], ["노치에 음악, 일정, 타이머를 띄워요.", "Music, calendar and timers in the notch."]],
      [["지금 재생 중", "Now Playing"], ["곡이 바뀌면 노치에 앨범 아트가 떠요.", "Album art in the notch when the song changes."]],
      [["입력", "Input"], ["한/영을 알아서 바꾸고, 스크롤 방향을 마우스와 트랙패드에 따로 정해요.", "Auto 한/영 switching and separate scroll directions."]],
      [["잠자기 방지", "Keep Awake"], ["덮개를 닫아도 맥을 깨워 둬요.", "Stays awake, even with the lid closed."]],
      [["메뉴 막대", "Menu Bar"], ["아이콘을 숨기고, 메뉴 막대에 달력도 띄워요.", "Hidden icons and a menu bar calendar."]],
      [["핫 코너", "Hot Corners"], ["화면 모서리마다 할 일을 정해요.", "An action for each screen corner."]],
      [["제스처", "Gestures"], ["세 손가락 탭이나 ⌘⌘로 원하는 걸 실행해요.", "Run anything with a three-finger tap or ⌘⌘."]],
      [["러너", "Runner"], ["메뉴 막대에서 작은 러너가 CPU만큼 뛰어요.", "A tiny runner in the menu bar shows CPU load."]],
      [["얼굴로 잠금 해제", "Face Unlock"], ["macOS 암호 창을 얼굴로 채워요.", "Fill macOS password prompts with your face."]],
      [["선반", "Shelf"], ["파일을 노치나 화면 끝에 잠깐 놓아 둬요.", "Park files at the notch or the screen edge."]],
    ],
  },
  {
    title: ["Mac", "Mac"],
    items: [
      [["앱", "Apps"], ["설치한 앱을 종류별로 모아 보여 줘요.", "Every app you have, grouped by kind."]],
      [["시스템", "System"], ["어느 앱이 CPU를 쓰는지 바로 봐요.", "See which app is using the CPU."]],
      [["디스플레이", "Displays"], ["외장 모니터 밝기와 소리를 맥에서 바꿔요.", "Monitor brightness and volume from the Mac."]],
      [["배터리", "Battery"], ["충전을 몇 퍼센트에서 멈출지 정해요.", "Choose where charging stops."]],
      [["저장 공간", "Storage"], ["지워도 되는 것만 지우고, 앱은 남은 파일까지 지워요.", "Clears only what's safe, and apps with their leftovers."]],
      [["압축", "Archives"], ["윈도우에서 풀어도 파일 이름이 안 깨져요.", "File names that survive Windows."]],
      [["파일 도구", "File Tools"], ["파일을 끌면서 ⇧를 누르면 변환하거나 줄여요.", "Hold ⇧ while dragging a file to convert or shrink it."]],
    ],
  },
];

export const permissions: [T, T][] = [
  [["손쉬운 사용", "Accessibility"], ["창 정리, 단축키, 링, 스니펫, 메뉴 막대", "Windows, shortcuts, the ring, snippets, menu bar"]],
  [["화면 기록", "Screen Recording"], ["캡처, 녹화, 색 추출", "Capture, recording, color picker"]],
  [["전체 디스크 접근", "Full Disk Access"], ["메뉴 막대 아이콘 숨기기, 저장 공간 분석", "Hiding menu bar icons, storage analysis"]],
  [["카메라", "Camera"], ["얼굴로 잠금 해제(기기 안에서만)", "Face Unlock, on device only"]],
];
