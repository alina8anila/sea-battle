// Create two WebDataRocks boards: my-board and enemy-board.
const leftNumbers = ["1","2","3","4","5","6","7","8","9","10"]; // left labels (rows)
const topLetters = ["A","B","C","D","E","F","G","H","I","J"]; // top labels (columns)

function makeBoardData() {
  const data = [];
  for (const r of leftNumbers) {
    for (const c of topLetters) {
      data.push({ row: r, col: c, value: 0 });
    }
  }
  return data;
}

function createPivot(containerId, data) {
    return new WebDataRocks({
        container: containerId,
        toolbar: false,
        height: 484,
        weight: 500,
        report: {
            dataSource: {
                data: data
            },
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
            if (cellData.type === "value" && cellData.value === 0) {
                cellBuilder.text = ""
            }
        }
    })
}

document.addEventListener('DOMContentLoaded', () => {
  const myData = makeBoardData();
  const enemyData = makeBoardData();
  // create pivots for the two containers in the HTML
  window.myPivot = createPivot('my-board', myData);
  window.enemyPivot = createPivot('enemy-board', enemyData);

  // Log reports to help debug visible columns/rows
  setTimeout(() => {
    try {
      console.log('myPivot report:', window.myPivot.getReport());
      console.log('enemyPivot report:', window.enemyPivot.getReport());
    } catch (e) {
      console.warn('Unable to get pivot report yet', e);
    }
  }, 500);
});