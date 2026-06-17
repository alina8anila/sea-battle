const rowlabel = ['A','B','C','D','E','F','G','H','I','J'];
const collabel = ['1','2','3','4','5','6','7','8','9','10'];
const ships = [
  { size: 4, count: 1 },
  { size: 3, count: 2 },
  { size: 2, count: 3 },
  { size: 1, count: 4 },
];

let gameActive = false;
let myTurn = false;
let myFlatData = [];
let enemyFlatData = [];
let myBoard = null;

const statusEl = document.getElementById('status');
const turnEl = document.getElementById('turn');

function generateRandomBoard() {
  const rows = 10, cols = 10;
  const board = Array.from({ length: rows }, () => Array(cols).fill(0));

  function canPlace(row, col, size, horizontal) {
    const dr = horizontal ? 0 : 1;
    const dc = horizontal ? 1 : 0;
    const endR = row + dr * (size - 1);
    const endC = col + dc * (size - 1);
    if (endR >= rows || endC >= cols) return false;
    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, endR + 1); r++) {
      for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, endC + 1); c++) {
        if (board[r][c] !== 0) return false;
      }
    }
    return true;
  }

  function place(row, col, size, horizontal) {
    const dr = horizontal ? 0 : 1;
    const dc = horizontal ? 1 : 0;
    for (let i = 0; i < size; i++) {
      board[row + dr * i][col + dc * i] = 1;
    }
  }

  for (const ship of ships) {
    for (let placed = 0; placed < ship.count; placed++) {
      let attempts = 0;
      let success = false;
      while (!success && attempts < 200) {
        const horizontal = Math.random() < 0.5;
        const row = Math.floor(Math.random() * rows);
        const col = Math.floor(Math.random() * cols);
        if (canPlace(row, col, ship.size, horizontal)) {
          place(row, col, ship.size, horizontal);
          success = true;
        }
        attempts++;
      }
      if (!success) return generateRandomBoard();
    }
  }
  return board;
}

function boardToFlat(board) {
  const data = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      data.push({ row: rowlabel[r], col: collabel[c], value: board[r][c] });
    }
  }
  return data;
}

function makeEmptyFlat() {
  const data = [];
  for (const r of rowlabel) {
    for (const c of collabel) {
      data.push({ row: r, col: c, value: 0 });
    }
  }
  return data;
}

function findCellIndex(dataArray, rowVal, colVal) {
  return dataArray.findIndex(d => d.row === rowVal && d.col === colVal);
}

function markSunkOnFlat(data, shipCells) {
  for (const cell of shipCells) {
    const r = rowlabel.indexOf(cell[0]);
    const c = parseInt(cell.slice(1)) - 1;
    const idx = findCellIndex(data, cell[0], cell.slice(1));
    if (idx !== -1) data[idx].value = 4;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 10 || nc < 0 || nc >= 10) continue;
        const nidx = findCellIndex(data, rowlabel[nr], collabel[nc]);
        if (nidx !== -1 && data[nidx].value === 0) data[nidx].value = 2;
      }
    }
  }
}

function createPivot(containerId, data) {
    const pivot = new WebDataRocks({
        container: containerId,
        toolbar: false,
        height: 484,
        report: {
            dataSource: { data: data },
            slice: {
                rows: [{ uniqueName: "row" }],
                columns: [{ uniqueName: "col" }],
                measures: [{ uniqueName: "value", aggregation: "sum" }]
            },
            options: {
                grid: {
                    showFilter: false,
                    showTotals: false,
                    showGrandTotals: false,
                    showHierarchies: false,
                    showHierarchyCaptions: false,
                    showReportFiltersArea: false,
                    showHeaders: false
                },
                configuratorButton: false,
                sorting: "off"
            },
            tableSizes: {
                columns: Array.from({ length: 11 }, (_, i) => ({ idx: i, width: 44 })),
                rows: Array.from({ length: 11 }, (_, i) => ({ idx: i, height: 44 }))
            }
        },
        customizeCell: function(cellBuilder, cellData) {
          cellBuilder.style["font-size"] = "25px";
          cellBuilder.style["text-align"] = "center";
          cellBuilder.style["vertical-align"] = "middle";
            if (cellData.type !== "value") return;
            cellBuilder.text = "";
            const val = cellData.value;
            if (val === 0) cellBuilder.style["background-color"] = "#1a5276";
            else if (val === 1) cellBuilder.style["background-color"] = "#808080";
            else if (val === 2){
                cellBuilder.text = "✕";
                cellBuilder.style["background-color"] = "#ffffff";
                cellBuilder.style["color"] = "#000";
            }else if (val === 3) cellBuilder.style["background-color"] = "#e74c3c";
            else if (val === 4)  cellBuilder.style["background-color"] = "#922b21";
        }
    });

    pivot.on("cellclick", function(cellData) {
        if (cellData.type !== "value") return;
        if (containerId === "my-board") return;
        if (!gameActive || !myTurn) return;
        const row = cellData.rows?.[0]?.caption;
        const col = cellData.columns?.[0]?.caption;
        if (row == null || col == null) return;
        const cell = row + col;
        const idx = findCellIndex(data, row, col);
        if (idx === -1 || data[idx].value !== 0) return;
        sendShot(cell);
    });

    return pivot;
}

function onWaiting() {
    statusEl.textContent = "Waiting for the opponent…";
    turnEl.textContent = "";
}

function generateField() {
    myBoard = generateRandomBoard();
    myFlatData = boardToFlat(myBoard);
    window.myPivot = createPivot('my-board', myFlatData);
}

function onMatched() {
    statusEl.textContent = "Opponent found! Choose a field";
    enemyFlatData = makeEmptyFlat();
    window.enemyPivot = createPivot('enemy-board', enemyFlatData);
    generateField();
    document.getElementById('btn-regenerate').style.display = '';
    document.getElementById('btn-ready').style.display = '';
}

function onStart(your_turn) {
    gameActive = true;
    document.getElementById('btn-regenerate').style.display = 'none';
    document.getElementById('btn-ready').style.display = 'none';
    statusEl.textContent = "The game has begun!";
    myTurn=your_turn;
    turnEl.textContent = myTurn ? "Your turn" : "Opponent's move";
}

function onShotResult(cell, result, ship) {
    const row = cell[0];
    const col = cell.slice(1);
    const idx = findCellIndex(enemyFlatData, row, col);
    if (idx === -1) return;

    if (result === "miss") {
        enemyFlatData[idx].value = 2;
        myTurn = false;
        turnEl.textContent = "Opponent's move";
    } else if (result === "hit") enemyFlatData[idx].value = 3;
    else if (result === "sunk") markSunkOnFlat(enemyFlatData, ship);
    else if (result === "win") {
        markSunkOnFlat(enemyFlatData, ship);
        statusEl.textContent = "You won! 🎉";
        turnEl.textContent = "";
        gameActive = false;
    }
    window.enemyPivot.updateData({ data: enemyFlatData });
}

function onIncomingShot(cell, result, ship) {
    const row = cell[0];
    const col = cell.slice(1);
    const idx = findCellIndex(myFlatData, row, col);
    if (idx === -1) return;

    if (result === "miss") {
        myFlatData[idx].value = 2;
        myTurn = true;
        turnEl.textContent = "Your turn";
    } else if (result === "hit") myFlatData[idx].value = 3;
    else if (result === "sunk") markSunkOnFlat(myFlatData, ship);
    else if (result === "win") {
        markSunkOnFlat(myFlatData, ship);
        statusEl.textContent = "You lose!";
        turnEl.textContent = "";
        gameActive = false;
    }
    window.myPivot.updateData({ data: myFlatData });
}

function onLostConnect(){
    gameActive = false;
    statusEl.textContent = "Opponent disconnected";
    turnEl.textContent = "";
}

document.getElementById('btn-new-game').addEventListener('click', () => {
    location.reload();
});

document.getElementById('btn-regenerate').addEventListener('click', generateField);

document.getElementById('btn-ready').addEventListener('click', () => {
    document.getElementById('btn-regenerate').style.display = 'none';
    document.getElementById('btn-ready').style.display = 'none';
    sendReady(myBoard);
});