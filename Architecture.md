## Стек
- Frontend: HTML + CSS + JavaScript + WebDataRocks (https://www.webdatarocks.com/)
- Backend: Python + FastAPI + WebSockets

## Структура проекту
battleship/
├── server/
│   └── main.py
├── client/
│   ├── index.html
│   ├── style.css
│   ├── game.js
│   └── socket.js
└── requirements.txt

## Правила гри
- Дошка 10×10, рядки A-J, колонки 1-10
- Кораблі: 1х4, 2х3, 3х2, 4х1
- Кораблі не торкаються один одного навіть по діагоналі
- Гравці ходять по черзі
- Промах — хід переходить до суперника
- Попадання — гравець ходить ще раз
- Гра закінчується коли всі кораблі одного гравця потоплені

## Frontend (client/)

### index.html
- Дві дошки WebDataRocks на сторінці
- Ліва дошка — своя (видно свої кораблі)
- Права дошка — дошка суперника (стріляємо сюди)
- Табло: чия черга, статус гри, повідомлення
- Кнопка "Нова гра"

### WebDataRocks — ГОЛОВНЕ
- Обидві дошки реалізовані ВИКЛЮЧНО через WebDataRocks pivot table
- Дошка = плоский масив об'єктів:
[
  { "row": "A", "col": "1", "value": 0 },
  { "row": "A", "col": "2", "value": 0 },
  ...
]
- Значення клітинки (value):
  0 = вода (порожньо)
  1 = корабель (тільки на своїй дошці)
  2 = промах
  3 = попадання
  4 = потоплений корабель
- Кольори клітинок через customizeCell в WebDataRocks:
  0 = синій
  1 = сірий
  2 = білий з хрестиком
  3 = червоний
  4 = темно-червоний
- Клік по клітинці дошки суперника = постріл
- Після кожного ходу оновлювати дошку через webdatarocks.updateData()

### game.js
- generateRandomBoard() — рандомна розстановка кораблів
  - розміщує кораблі випадково
  - перевіряє що кораблі не перетинаються
  - перевіряє що кораблі не торкаються один одного
  - повертає масив 10х10 (0 = вода, 1 = корабель)
- startGame(your_turn) — ініціалізація гри
- handleShotResult(cell, result) — оновлює дошку суперника після свого пострілу
- handleIncomingShot(cell, result) — оновлює свою дошку після пострілу суперника
- handleGameOver(winner) — показує результат
- boardToFlat(board) — конвертує масив 10х10 в плоский масив для WebDataRocks

### socket.js
- Підключення: new WebSocket("ws://localhost:8000/ws")
- sendReady(board) — надсилає розстановку кораблів на сервер
- sendShot(cell) — надсилає постріл на сервер (cell = "B5")
- Обробка повідомлень від сервера:
  "waiting"       → показати "Чекаємо суперника"
  "start"         → викликати startGame(your_turn)
  "shot_result"   → викликати handleShotResult(cell, result)
  "incoming_shot" → викликати handleIncomingShot(cell, result)
  "game_over"     → викликати handleGameOver(winner)

## Backend (server/main.py)

### Структура кімнати в пам'яті сервера
rooms = {
  "room_id": {
    "player1": websocket,
    "player2": websocket або None,
    "board1": масив 10х10,
    "board2": масив 10х10,
    "player1_ready": False,
    "player2_ready": False,
    "turn": "player1",
    "status": "waiting" або "playing"
  }
}

### Логіка сервера
1. Гравець підключається → шукаємо вільну кімнату
   - немає вільної → створюємо нову, надсилаємо "waiting"
   - є вільна → додаємо гравця, надсилаємо обом "start"

2. Отримали "ready" від гравця → зберігаємо його дошку
   - обидва готові → надсилаємо обом "start" з чиєю чергою

3. Отримали "shot" від гравця → перевіряємо
   - чи його черга (якщо не його — ігноруємо)
   - результат: "miss", "hit", "sunk", "win"
   - надсилаємо "shot_result" тому хто стріляв
   - надсилаємо "incoming_shot" суперникові
   - якщо "miss" → міняємо чергу
   - якщо "win" → надсилаємо обом "game_over"

4. Гравець відключився → надсилаємо суперникові "game_over"

### Функція перевірки пострілу
- Приймає дошку і клітинку ("B5")
- Повертає "miss", "hit", "sunk" або "win"
- Позначає клітинку як підбиту
- Перевіряє чи потоплений весь корабель
- Перевіряє чи всі кораблі потоплені

## requirements.txt
fastapi
uvicorn
websockets

## Запуск
cd server
uvicorn main:app --host 0.0.0.0 --port 8000
