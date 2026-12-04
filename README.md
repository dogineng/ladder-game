# 🎲 사다리타기 게임 (Flask Ladder Game)

Python **Flask** 백엔드와 HTML5 Canvas + Web Audio API 프론트엔드로 구현한 인터랙티브 **사다리타기 웹 게임**입니다.  
참여자 인원수(2~12명)와 이름·도착 결과를 자유롭게 설정하고, 사다리 도착과 동시에 **최종 결정 팝업창**, **팡파레 음향**, **축하 일러스트 및 꽃가루 폭죽**을 즐길 수 있습니다.

---

## ✨ 주요 기능

- **유연한 참여자 및 결과 설정**
  - 참여자 인원수 조절 (`2명 ~ 12명`, `-`/`+` 버튼, 숫자 직접 입력, 빠른 선택 버튼 `2/4/6/8명`)
  - 각 참여자 이름 및 도착 결과(상품/벌칙 등) 개별 입력
  - `✨ 예시 채우기`, `🔀 결과 섞기`, `↺ 초기화` 편의 기능 제공
- **공정한 Python 사다리 생성 엔진 (`ladder_logic.py`)**
  - 동일 행 내 인접 가로줄 충돌을 방지하여 모든 참여자와 결과가 **1:1(Bijection) 매칭**되도록 보장
  - `/api/generate` REST API를 통해 사다리 가로줄(`rungs`) 및 경로 좌표(`traces`) 생성
- **실시간 사다리 타기 애니메이션**
  - 상단 참여자 클릭으로 **개별 출발** 또는 **`▶ 전체 동시 출발`** 지원
  - 결과 가리기(`❓ 비밀 결과`) / 미리보기 토글 지원
- **최종 결정 팝업창 & 팡파레 효과**
  - 사다리 도착과 동시에 **최종 결정 팝업창(Modal)** 출력
  - **Web Audio API** 기반 브라스 팡파레 음향, 사다리 이동/횡단 효과음(음소거 토글 지원)
  - **팡파레 SVG 일러스트(`static/images/fanfare.svg`)** 및 화면 전체 **꽃가루(Confetti) 폭죽 애니메이션**

---

## 🛠️ 기술 스택

- **Backend**: Python 3.11+, Flask (`>=3.0.0`)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas, Web Audio API
- **Testing**: Python `unittest`
- **Dev Environment**: VS Code (`debugpy` launch 설정 포함)

---

## 📁 프로젝트 구조

```text
ladder_game/
├── .vscode/
│   ├── launch.json          # VS Code F5 디버그/실행 설정 (.venv 사용)
│   └── settings.json        # 기본 Python 인터프리터 및 unittest 설정
├── static/
│   ├── css/style.css        # 반응형 UI 및 팝업/팡파레 애니메이션 스타일
│   ├── images/fanfare.svg   # 축하 트로피·나팔·별빛 팡파레 일러스트
│   └── js/
│       ├── ladder.js        # 사다리 렌더링, 경로 애니메이션, 꽃가루 및 팝업 제어
│       └── sound.js         # Web Audio API 기반 이동음 및 팡파레 사운드 합성
├── templates/
│   └── index.html           # 메인 웹 페이지 템플릿
├── tests/
│   └── test_ladder.py       # 사다리 로직 및 Flask API 단위·통합 테스트
├── .gitignore
├── app.py                   # Flask 애플리케이션 엔트리포인트
├── ladder_logic.py          # 사다리 생성 및 경로 추적 핵심 모듈
├── requirements.txt         # Python 패키지 의존성
├── vercel.json              # Vercel 서버리스 배포 설정
└── README.md
```

---

## 💻 로컬 / VS Code에서 실행하기

### 1. VS Code에서 바로 실행 (`F5`)
1. VS Code에서 **파일 > 폴더 열기**로 `C:\antigravity\ladder_game` 폴더를 엽니다.
2. 프로젝트 전용 가상환경(`.venv`)이 이미 구성되어 있으므로, [app.py](app.py)를 열고 **`F5`** 키를 누릅니다.
3. 서버가 시작되며 브라우저에서 `http://127.0.0.1:5000` 이 자동으로 열립니다.

### 2. 터미널에서 직접 실행
처음 환경에서 가상환경을 새로 구성해야 하는 경우 아래 순서대로 실행합니다.

```powershell
# 1) 가상환경 생성 및 활성화 (Windows PowerShell)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# 2) 패키지 설치
pip install -r requirements.txt

# 3) Flask 서버 실행
python app.py
```

---

## 🧪 테스트 실행

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

- 사다리 가로줄 비인접 규칙, 인원수별(2~12명) 1:1 매칭 검증, `/`, `/health`, `/api/generate` 응답 테스트를 포함합니다.

---

## 🔌 API 엔드포인트

| Method | Path | 설명 |
| --- | --- | --- |
| `GET` | `/` | 사다리타기 메인 페이지 렌더링 |
| `GET` | `/health` | 서버 상태 확인 (`{"status": "ok"}`) |
| `POST` | `/api/generate` | 참여자 수/이름/결과를 받아 사다리 구조 및 추적 경로 JSON 반환 |

---

## 🚀 GitHub & Vercel 배포 가이드

### 1. GitHub 저장소 업로드 준비
`.venv/` 가상환경 폴더와 `__pycache__/` 캐시 파일은 GitHub에 올라가지 않도록 `.gitignore`에 제외 항목을 추가하는 것을 권장합니다.

```gitignore
.venv/
__pycache__/
*.pyc
.DS_Store
```

```bash
git init
git add .
git commit -m "Initial commit: Flask Ladder Game"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

### 2. Vercel 연동 및 배포
1. [Vercel](https://vercel.com/) 대시보드에서 **Add New... > Project** 를 선택합니다.
2. 방금 푸시한 GitHub 저장소를 Import 합니다.
3. Vercel의 Python(Flask) 서버리스 환경에서는 `app.py`의 `app` 객체(`Flask(__name__)`)를 엔트리포인트로 사용합니다. 필요 시 루트에 `vercel.json` 설정을 추가한 뒤 **Deploy**를 클릭하면 배포가 완료됩니다.
4. 배포 완료 후 발급되는 `https://<project>.vercel.app` 주소로 PC와 모바일 어디서나 접속할 수 있습니다.
