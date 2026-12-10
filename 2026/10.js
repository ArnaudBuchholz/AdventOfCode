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

  // Part 2: broadcast mode. A single instruction (U/D/L/R) is sent to every
  // robot at once; each robot takes the step if its target cell is walkable,
  // otherwise it stays. We need the shortest instruction string that leaves
  // every robot on a (distinct) shelter simultaneously.
  //
  // Because the robots share one instruction stream, part 1's independent
  // paths + matching no longer applies. Instead we search the JOINT state
  // (the set of all robot positions). Each move maps the whole set through the
  // wall-blocked shift; the first time we reach "occupied == shelters" gives
  // the answer. Robots that collide onto one cell merge forever, shrinking the
  // set below the shelter count, so those states never reach the goal.
  //
  // Plain BFS blows up for the larger regions (12 robots), so we run A*.
  // Heuristic: max over robots of that robot's own shortest distance to the
  // nearest shelter (precomputed by a multi-source BFS from all shelters).
  // It is admissible and consistent: every instruction advances each robot by
  // at most one step, so the string can't be shorter than the slowest robot's
  // solo path, and one move changes each robot's distance by at most 1.
  const DIRS = [[1, 0], [-1, 0], [0, -1], [0, 1]]

  // Priority queue for A*: always returns the pending state with the smallest
  // `f` (= g + h) next. A binary heap is an array that behaves like a complete
  // binary tree -- for the node at index i, its children live at 2i+1 / 2i+2
  // and its parent at (i-1)>>1. The invariant "every parent's f <= its
  // children's f" keeps the global minimum at index 0, giving O(log n) push and
  // pop (vs O(n) for rescanning a plain list every time).
  class MinHeap {
    constructor () { this.items = [] }
    get size () { return this.items.length }
    // Add an item, then "sift up": bubble it toward the root while it is
    // smaller than its parent, so the parent<=child invariant is restored.
    push (item) {
      const a = this.items
      a.push(item) // drop it at the end...
      let i = a.length - 1
      while (i > 0) {
        const parent = (i - 1) >> 1
        if (a[parent].f <= a[i].f) break // parent already smaller -> settled
        ;[a[parent], a[i]] = [a[i], a[parent]] // else swap up and keep climbing
        i = parent
      }
    }

    // Remove and return the minimum (the root), then "sift down": move the last
    // element into the root and repeatedly swap it with its SMALLER child until
    // both children are larger. Swapping with the smaller child is what keeps
    // the invariant intact. At most log n steps.
    pop () {
      const a = this.items
      const top = a[0] // the minimum we hand back
      const last = a.pop() // detach the last element...
      if (a.length) {
        a[0] = last // ...and promote it to the root to fill the hole
        let i = 0
        const n = a.length
        while (true) {
          const l = 2 * i + 1
          const r = 2 * i + 2
          let smallest = i
          if (l < n && a[l].f < a[smallest].f) smallest = l
          if (r < n && a[r].f < a[smallest].f) smallest = r
          if (smallest === i) break // both children bigger -> settled
          ;[a[smallest], a[i]] = [a[i], a[smallest]] // else swap
          i = smallest
        }
      }
      return top
    }
  }

  const broadcastRegion = (grid) => {
    const height = grid.length
    const width = Math.max(...grid.map(row => row.length))
    // Naming convention: a linear "offset" is encode(x, y) = y * width + x.
    // Every variable that holds one ends in "Offset" (and arrays of them in
    // "Offsets"), to distinguish them from plain x / y coordinates.
    const encode = (x, y) => y * width + x
    const decode = (offset) => {
      const x = offset % width
      const y = (offset - x) / width
      return { x, y }
    }

    const walkable = new Uint8Array(width * height)
    const robotOffsets = []
    const shelterOffsets = []
    for (let y = 0; y < height; ++y) {
      for (let x = 0; x < grid[y].length; ++x) {
        const cell = grid[y][x]
        if (!WALKABLE.has(cell)) continue
        walkable[encode(x, y)] = 1
        if (cell === '@') robotOffsets.push(encode(x, y))
        else if (cell === 'S') shelterOffsets.push(encode(x, y))
      }
    }

    // Multi-source BFS from every shelter: nearest[offset] = steps from that
    // cell to the closest shelter (walls only). -1 means unreachable.
    const nearest = new Int32Array(width * height).fill(-1)
    let frontier = []
    for (const shelterOffset of shelterOffsets) {
      nearest[shelterOffset] = 0
      frontier.push(shelterOffset)
    }
    let layer = 0
    while (frontier.length) {
      ++layer
      const next = []
      for (const offset of frontier) {
        const { x, y } = decode(offset)
        for (const [dx, dy] of DIRS) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
          const neighborOffset = encode(nx, ny)
          if (!walkable[neighborOffset] || nearest[neighborOffset] !== -1) continue
          nearest[neighborOffset] = layer
          next.push(neighborOffset)
        }
      }
      frontier = next
    }

    const heuristic = (state) => {
      let max = 0
      for (const offset of state) {
        if (nearest[offset] < 0) return Infinity
        if (nearest[offset] > max) max = nearest[offset]
      }
      return max
    }

    const goalKey = shelterOffsets.slice().sort((a, b) => a - b).join(',')
    const start = robotOffsets.slice().sort((a, b) => a - b)
    const startKey = start.join(',')
    if (startKey === goalKey) return 0

    // A* notation: g = real cost so far (instructions used to reach a state),
    // h = heuristic estimate of cost remaining, f = g + h = the heap priority.
    //
    // bestG maps each state key -> the smallest g found to reach that exact
    // robot configuration ("fewest instructions known to get the robots into
    // this layout"). It is A*'s smarter visited set, doing two jobs:
    //   1. Prune neighbors we already know an equal-or-cheaper way to reach.
    //   2. Discard stale heap entries (see the lazy-deletion guard below).
    // BFS could get by with a plain seen-set because it meets every state at
    // its cheapest depth first; A* explores by f, not depth, so it may find a
    // cheaper route to a state later -- bestG records the best and rejects
    // regressions.
    const bestG = new Map([[startKey, 0]])
    const heap = new MinHeap()
    heap.push({ f: heuristic(start), g: 0, state: start, key: startKey })

    while (heap.size) {
      const { g, state, key } = heap.pop() // cheapest f first
      // Consistent heuristic => the first time the goal is popped, g is optimal.
      if (key === goalKey) return g
      // Lazy deletion: a binary heap has no cheap decrease-key, so when we find
      // a shorter path to a state we just push a fresh entry and leave the old
      // one behind. A stale entry's g exceeds the best we have since recorded in
      // bestG, so we drop it here instead of re-expanding it.
      if (g > bestG.get(key)) continue

      for (const [dx, dy] of DIRS) {
        const moved = new Array(state.length)
        for (let i = 0; i < state.length; ++i) {
          const offset = state[i]
          const { x, y } = decode(offset)
          const nx = x + dx
          const ny = y + dy
          const neighborOffset = encode(nx, ny)
          moved[i] = (nx >= 0 && nx < width && ny >= 0 && ny < height && walkable[neighborOffset])
            ? neighborOffset
            : offset
        }
        moved.sort((a, b) => a - b)
        const nextKey = moved.join(',')
        const nextG = g + 1
        // bestG job 1: if we already know an equal-or-cheaper way into this
        // configuration, this path is redundant -- don't even queue it.
        if (bestG.has(nextKey) && bestG.get(nextKey) <= nextG) continue
        const h = heuristic(moved)
        if (h === Infinity) continue // a robot can't reach any shelter: dead end
        bestG.set(nextKey, nextG) // record the new best cost to this state
        heap.push({ f: nextG + h, g: nextG, state: moved, key: nextKey })
      }
    }
    return -1
  }

  const regions = parseRegions(input)

  let solution1 = 1
  let solution2 = 1
  for (const [i, grid] of regions.entries()) {
    const value1 = solveRegion(grid)
    const value2 = broadcastRegion(grid)
    if (verbose) {
      console.log(`region ${i + 1}: part1=${value1} part2=${value2}`)
    }
    solution1 *= value1
    solution2 *= value2
  }

  yield solution1
  yield solution2
})
