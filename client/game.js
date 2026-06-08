const myPivot = new WebDataRocks({
  container: "my-board",
  toolbar: false,
  report: {
    // data — масив об'єктів { row, col, value }
    dataSource: { data: [] },
    slices: {
      rows: [{ uniqueName: "row" }],
      columns: [{ uniqueName: "col" }],
      measures: [{ uniqueName: "value", aggregation: "sum" }]
    },
    options: {
      grid: {
        showFilter: false,
        showHeaders: true
      }
    }
  },
  customizeCell: function (cellData, cellStyle) {
  }
});

const enemyPivot = new WebDataRocks({
  container: "enemy-board",
  toolbar: false,
  report: {
    dataSource: { data: [] },
    slices: {
      rows: [{ uniqueName: "row" }],
      columns: [{ uniqueName: "col" }],
      measures: [{ uniqueName: "value", aggregation: "sum" }]
    },
    options: {
      grid: {
        showFilter: false,
        showHeaders: true
      }
    }
  },
  customizeCell: function (cellData, cellStyle) {
  }
});