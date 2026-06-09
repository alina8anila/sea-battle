const rowlabel = ['A','B','C','D','E','F','G','H','I','J'];
const collabel = ['1','2','3','4','5','6','7','8','9','10'];
const ships = [
  { size: 4, count: 1 },
  { size: 3, count: 2 },
  { size: 2, count: 3 },
  { size: 1, count: 4 },
];
let gameActive = false;
let myFlatData = [];
let enemyFlatData = [];
let enemyShips = [];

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

function getShipCells(r, c) {
  if (enemyShips[r][c] !== 1) return [];
  const hasLeft = c > 0 && enemyShips[r][c - 1] === 1;
  const hasRight = c < 9 && enemyShips[r][c + 1] === 1;
  const hasUp = r > 0 && enemyShips[r - 1][c] === 1;
  const hasDown = r < 9 && enemyShips[r + 1][c] === 1;
  const cells = [];
  if (hasLeft || hasRight) {
    let left = c;
    while (left > 0 && enemyShips[r][left - 1] === 1) left--;
    let right = c;
    while (right < 9 && enemyShips[r][right + 1] === 1) right++;
    for (let cc = left; cc <= right; cc++) cells.push({ r, c: cc });
  } else if (hasUp || hasDown) {
    let top = r;
    while (top > 0 && enemyShips[top - 1][c] === 1) top--;
    let bottom = r;
    while (bottom < 9 && enemyShips[bottom + 1][c] === 1) bottom++;
    for (let rr = top; rr <= bottom; rr++) cells.push({ r: rr, c });
  } else {
    cells.push({ r, c });
  }
  return cells;
}

function markSunk(r, c, data) {
  const shipCells = getShipCells(r, c);
  if (shipCells.length === 0) return false;
  const allHit = shipCells.every(({ r, c }) => {
    const idx = findCellIndex(data, rowlabel[r], collabel[c]);
    return idx !== -1 && data[idx].value === 3;
  });
  if (!allHit) return false;
  shipCells.forEach(({ r, c }) => {
    const idx = findCellIndex(data, rowlabel[r], collabel[c]);
    if (idx !== -1) data[idx].value = 4;
  });
  const marked = new Set();
  shipCells.forEach(({ r: sr, c: sc }) => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = sr + dr;
        const nc = sc + dc;
        if (nr < 0 || nr >= 10 || nc < 0 || nc >= 10) continue;
        const key = `${nr},${nc}`;
        if (marked.has(key)) continue;
        marked.add(key);
        if (enemyShips[nr][nc] === 1) continue;
        const idx = findCellIndex(data, rowlabel[nr], collabel[nc]);
        if (idx !== -1 && data[idx].value === 0) data[idx].value = 2;
      }
    }
  });
  return true;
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
        if (!gameActive) return;
        const row = cellData.rows?.[0]?.caption;
        const col = cellData.columns?.[0]?.caption;
        if (row == null || col == null) return;
        const idx = findCellIndex(data, row, col);
        if (idx === -1 || data[idx].value !== 0) return;
        const r = rowlabel.indexOf(row);
        const c = parseInt(col) - 1;
        const hit = enemyShips[r][c] === 1;
        data[idx].value = hit ? 3 : 2;
        if (hit) markSunk(r, c, data);
        pivot.updateData({ data: data });
    });

    return pivot;
}

function initGame() {
    const myBoard = generateRandomBoard();
    myFlatData = boardToFlat(myBoard);
    enemyShips = generateRandomBoard();
    enemyFlatData = makeEmptyFlat();
    gameActive = true;
    window.myPivot = createPivot('my-board', myFlatData);
    window.enemyPivot = createPivot('enemy-board', enemyFlatData);
}

document.addEventListener('DOMContentLoaded', initGame);
document.getElementById('btn-new-game').addEventListener('click', initGame);