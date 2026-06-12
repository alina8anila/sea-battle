import json
import random
from typing import Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()

ROWS = 10
COLS = 10
ROW_LABELS = [chr(ord('A') + i) for i in range(ROWS)]


class Room:
    def __init__(self, room_id: str, player1: WebSocket):
        self.id = room_id
        self.player1 = player1
        self.player2: Optional[WebSocket] = None
        self.board1: Optional[list[list[int]]] = None
        self.board2: Optional[list[list[int]]] = None
        self.ready1 = False
        self.ready2 = False
        self.turn = 1
        self.status = "waiting"


rooms: dict[str, Room] = {}
room_id_counter = 0


def next_room_id() -> str:
    global room_id_counter
    room_id_counter += 1
    return f"room_{room_id_counter}"


async def send_json(ws: WebSocket, data: dict):
    await ws.send_text(json.dumps(data, ensure_ascii=False, default=str))


def get_boards(room: Room, ws: WebSocket) -> tuple[list[list[int]], list[list[int]]]:
    if ws is room.player1: return room.board1, room.board2
    return room.board2, room.board1

def to_cell(r: int, c: int) -> str:
    return ROW_LABELS[r] + str(c + 1)


def get_ship_cells(board: list[list[int]], r: int, c: int) -> list[tuple[int, int]]:
    has_left = c > 0 and board[r][c - 1] in (1, 3)
    has_right = c < COLS - 1 and board[r][c + 1] in (1, 3)
    has_up = r > 0 and board[r - 1][c] in (1, 3)
    has_down = r < ROWS - 1 and board[r + 1][c] in (1, 3)

    cells = []
    if has_left or has_right:
        left = c
        while left > 0 and board[r][left - 1] in (1, 3): left -= 1
        right = c
        while right < COLS - 1 and board[r][right + 1] in (1, 3):
            right += 1
        for cc in range(left, right + 1):
            cells.append((r, cc))
    elif has_up or has_down:
        top = r
        while top > 0 and board[top - 1][c] in (1, 3): top -= 1
        bottom = r
        while bottom < ROWS - 1 and board[bottom + 1][c] in (1, 3):
            bottom += 1
        for rr in range(top, bottom + 1):
            cells.append((rr, c))
    else:
        cells.append((r, c))

        print('  cells:', cells)

    return cells


def check_shot(board: list[list[int]], r: int, c: int) -> tuple[str, Optional[list[tuple[int, int]]]]:
    if board[r][c] == 0:
        board[r][c] = 2
        return "miss", None

    board[r][c] = 3
    ship_cells = get_ship_cells(board, r, c)
    all_hit = all(board[sr][sc] == 3 for sr, sc in ship_cells)

    if not all_hit: return "hit", None

    for sr, sc in ship_cells:
        board[sr][sc] = 4
    for sr, sc in ship_cells:
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                if dr == 0 and dc == 0:
                    continue
                nr, nc = sr + dr, sc + dc
                if 0 <= nr < ROWS and 0 <= nc < COLS and board[nr][nc] == 0: board[nr][nc] = 2

    if any(1 in row for row in board): return "sunk", ship_cells

    return "win", ship_cells



@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()

    room: Optional[Room] = None
    player_num = 0

    for r in rooms.values():
        if r.player2 is None and r.status == "waiting":
            room = r
            room.player2 = ws
            player_num = 2
            break

    if room is None:
        room_id = next_room_id()
        room = Room(room_id, ws)
        rooms[room_id] = room
        player_num = 1

    try:
        if player_num == 1:
            await send_json(ws, {"type": "waiting"})
        else:
            room.turn = random.choice([1, 2])
            await send_json(ws, {"type": "matched"})
            await send_json(room.player1, {"type": "matched"})

        while True:
            raw = await ws.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")

            if msg_type == "ready":
                if player_num == 1:
                    room.board1 = msg["board"]
                    room.ready1 = True
                else:
                    room.board2 = msg["board"]
                    room.ready2 = True

                if room.ready1 and room.ready2:
                    room.status = "playing"
                    await send_json(room.player1, {"type": "start", "your_turn": room.turn == 1})
                    await send_json(room.player2, {"type": "start", "your_turn": room.turn == 2})

            elif msg_type == "shot":
                if room.status != "playing": continue
                if (player_num == 1 and room.turn != 1) or (player_num == 2 and room.turn != 2):
                    await send_json(ws, {"type": "error", "message": "Не ваш хід"})
                    continue

                cell :str = msg["cell"]
                try:
                    row = ord(cell[0].upper()) - ord('A')
                    col = int(cell[1:]) - 1
                except (ValueError, IndexError):
                    await send_json(ws, {"type": "error", "message": "Неправильна клітинка"})
                    continue
                if not (0 <= row < ROWS and 0 <= col < COLS):
                    await send_json(ws, {"type": "error", "message": "Неправильна клітинка"})
                    continue

                _, enemy_board = get_boards(room, ws)
                result, ship_cells = check_shot(enemy_board, row, col)

                shot_msg = {"type": "shot_result", "cell": cell, "result": result}
                incoming_msg = {"type": "incoming_shot", "cell": cell, "result": result}
                if ship_cells:
                    cells_list = [to_cell(r, c) for r, c in ship_cells]
                    shot_msg["ship"] = cells_list
                    incoming_msg["ship"] = cells_list

                await send_json(ws, shot_msg)
                if room.player1 and room.player2:
                    other_ws = room.player2 if ws is room.player1 else room.player1
                    await send_json(other_ws, incoming_msg)

                if result == "win":
                    if room.player1: await send_json(room.player1, {"type": "game_over", "winner": player_num})
                    if room.player2: await send_json(room.player2, {"type": "game_over", "winner": player_num})
                    room.status = "finished"
                if result == "miss": room.turn = 2 if room.turn == 1 else 1

    except WebSocketDisconnect:
        if room:
            other_ws = room.player2 if ws is room.player1 else room.player1
            if other_ws:
                try:
                    await send_json(other_ws, {"type": "game_over", "winner": 0, "reason": "disconnect"})
                except Exception:
                    pass
            if room.id in rooms:
                del rooms[room.id]
