require('../challenge')(function * ({
  input,
  verbose
}) {
  const WALKABLE = new Set(['.', '@', 'S'])

  const parseRegions = (input) =>
    input
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map(block => block.split('\n').filter(line => line.length > 0))
      .filter(grid => grid.length > 0)

  const bfsDistances = (grid, sx, sy) => {
    const dist = grid.map(row => new Array(row.length).fill(-1))
    dist[sy][sx] = 0
    let frontier = [[sx, sy]]
    while (frontier.length) {
      const next = []
      for (const [x, y] of frontier) {
        const d = dist[y][x] + 1
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const nx = x + dx
          const ny = y + dy
          const cell = grid[ny]?.[nx]
          if (!cell || !WALKABLE.has(cell)) {
            continue
          }
          if (dist[ny][nx] !== -1) {
            continue
          }
          dist[ny][nx] = d
          next.push([nx, ny])
        }
      }
      frontier = next
    }
    return dist
  }

  // Hungarian algorithm (Kuhn-Munkres), O(n^3), minimum-cost perfect matching
  // on a square cost matrix. Returns the minimum total cost.
  //
  // Worked 3x3 example (same algorithm, shown in the easier-to-follow
  // "subtract minima then cover zeros" form; this code tracks the same
  // numbers implicitly as rowPotentials/colPotentials):
  //
  //   cost =            c1 c2 c3
  //              r1 [    4  1  3 ]
  //              r2 [    2  0  5 ]
  //              r3 [    3  2  2 ]
  //
  //   1. Subtract each ROW's minimum (r1:-1, r2:-0, r3:-2):
  //              [ 3 0 2 ] [ 2 0 5 ] [ 1 0 0 ]
  //   2. Subtract each COLUMN's minimum (c1:-1, c2:-0, c3:-0):
  //              r1 [ 2 0 2 ]
  //              r2 [ 1 0 5 ]
  //              r3 [ 0 0 0 ]
  //      Zeros = "free" cells (reduced cost 0). But we can't pick 3
  //      independent zeros yet: every zero sits in column c2 or row r3.
  //   3. Cover all zeros with as few lines as possible: {col c2, row r3}
  //      = 2 lines < 3, so not optimal yet. Take the smallest UNCOVERED
  //      value (=1), subtract it from uncovered cells, add it where two
  //      lines cross (r3c2):
  //              r1 [ 1 0 1 ]
  //              r2 [ 0 0 4 ]
  //              r3 [ 0 1 0 ]
  //   4. Now 3 independent zeros exist: r1->c2, r2->c1, r3->c3.
  //      Back in the original cost: 1 + 2 + 2 = 5  (the minimum).
  //
  //   This code reaches the same answer by adding one row at a time and
  //   finding the cheapest "augmenting path" of reduced-cost-0 cells
  //   (a Dijkstra-style search), bumping potentials by `delta` whenever
  //   it gets stuck -- exactly the step-3 adjustment above.
  const minCostAssignment = (cost) => {
    const n = cost.length
    const INF = Infinity
    const rowPotentials = new Array(n + 1).fill(0)
    const colPotentials = new Array(n + 1).fill(0)
    const columnToRowMatch = new Array(n + 1).fill(0) // columnToRowMatch[col] = row matched to that column
    const cameFrom = new Array(n + 1).fill(0)
    for (let row = 1; row <= n; ++row) {
      columnToRowMatch[0] = row
      let col0 = 0
      const minReducedCost = new Array(n + 1).fill(INF)
      const used = new Array(n + 1).fill(false)
      do {
        used[col0] = true
        const row0 = columnToRowMatch[col0]
        let delta = INF
        let col1 = -1
        for (let col = 1; col <= n; ++col) {
          if (used[col]) continue
          const cur = cost[row0 - 1][col - 1] - rowPotentials[row0] - colPotentials[col]
          if (cur < minReducedCost[col]) {
            minReducedCost[col] = cur
            cameFrom[col] = col0
          }
          if (minReducedCost[col] < delta) {
            delta = minReducedCost[col]
            col1 = col
          }
        }
        for (let col = 0; col <= n; ++col) {
          if (used[col]) {
            rowPotentials[columnToRowMatch[col]] += delta
            colPotentials[col] -= delta
          } else {
            minReducedCost[col] -= delta
          }
        }
        col0 = col1
      } while (columnToRowMatch[col0] !== 0)
      do {
        const prevCol = cameFrom[col0]
        columnToRowMatch[col0] = columnToRowMatch[prevCol]
        col0 = prevCol
      } while (col0)
    }
    let total = 0
    for (let col = 1; col <= n; ++col) {
      total += cost[columnToRowMatch[col] - 1][col - 1]
    }
    return total
  }

  const solveRegion = (grid) => {
    const robots = []
    const shelters = []
    for (let y = 0; y < grid.length; ++y) {
      for (let x = 0; x < grid[y].length; ++x) {
        if (grid[y][x] === '@') {
          robots.push([x, y])
        } else if (grid[y][x] === 'S') {
          shelters.push([x, y])
        }
      }
    }

    const cost = robots.map(([rx, ry]) => {
      const dist = bfsDistances(grid, rx, ry)
      return shelters.map(([sx, sy]) => {
        const d = dist[sy][sx]
        return d === -1 ? Infinity : d
      })
    })

    return minCostAssignment(cost)
  }

  const regions = parseRegions(input)

  let solution1 = 1
  for (const [i, grid] of regions.entries()) {
    const value = solveRegion(grid)
    if (verbose) {
      console.log(`region ${i + 1}: ${value}`)
    }
    solution1 *= value
  }

  yield solution1
})
