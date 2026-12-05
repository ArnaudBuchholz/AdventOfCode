require('../challenge')(async function * ({
  lines,
  verbose
}) {
  // Find S and E positions
  let startX, startY, endX, endY
  for (let y = 0; y < lines.length; y++) {
    for (let x = 0; x < lines[y].length; x++) {
      if (lines[y][x] === 'S') { startX = x; startY = y }
      if (lines[y][x] === 'E') { endX = x; endY = y }
    }
  }

  // 0=North, 1=East, 2=South, 3=West
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 }
  ]

  class MinHeap {
    constructor () { this.h = [] }
    push (item) { this.h.push(item); this._up(this.h.length - 1) }
    pop () {
      const top = this.h[0]
      const last = this.h.pop()
      if (this.h.length) { this.h[0] = last; this._down(0) }
      return top
    }

    get size () { return this.h.length }
    _up (i) {
      while (i > 0) {
        const p = (i - 1) >> 1
        if (this.h[p][0] > this.h[i][0]) { [this.h[p], this.h[i]] = [this.h[i], this.h[p]]; i = p } else break
      }
    }

    _down (i) {
      const n = this.h.length
      while (true) {
        let s = i; const l = 2 * i + 1; const r = l + 1
        if (l < n && this.h[l][0] < this.h[s][0]) s = l
        if (r < n && this.h[r][0] < this.h[s][0]) s = r
        if (s === i) break
        ;[this.h[i], this.h[s]] = [this.h[s], this.h[i]]; i = s
      }
    }
  }

  function dijkstra () {
    const pq = new MinHeap()
    pq.push([0, startX, startY, 1]) // facing East
    const dist = new Map()
    const prev = new Map() // key -> Set of predecessor keys
    dist.set(`${startX},${startY},1`, 0)

    while (pq.size) {
      const [score, x, y, dir] = pq.pop()
      const key = `${x},${y},${dir}`
      if ((dist.get(key) ?? Infinity) < score) continue

      const relax = (newScore, nx, ny, nd) => {
        const nk = `${nx},${ny},${nd}`
        const best = dist.get(nk) ?? Infinity
        if (newScore < best) {
          dist.set(nk, newScore)
          prev.set(nk, new Set([key]))
          pq.push([newScore, nx, ny, nd])
        } else if (newScore === best) {
          prev.get(nk).add(key)
        }
      }

      // Move forward
      const { dx, dy } = dirs[dir]
      if (lines[y + dy]?.[x + dx] !== '#') {
        relax(score + 1, x + dx, y + dy, dir)
      }

      // Turn clockwise / counterclockwise (no position change)
      relax(score + 1000, x, y, (dir + 1) % 4)
      relax(score + 1000, x, y, (dir + 3) % 4)
    }

    return { dist, prev }
  }

  const { dist, prev } = dijkstra()

  // Part 1: lowest score to reach E (any direction)
  let minScore = Infinity
  for (let d = 0; d < 4; d++) {
    minScore = Math.min(minScore, dist.get(`${endX},${endY},${d}`) ?? Infinity)
  }

  if (verbose) console.log('Part 1 :\n--------')
  yield minScore

  // Part 2: count distinct tiles on any best path via backtracking
  const tiles = new Set()
  const visited = new Set()
  const stack = []
  for (let d = 0; d < 4; d++) {
    if ((dist.get(`${endX},${endY},${d}`) ?? Infinity) === minScore) {
      stack.push(`${endX},${endY},${d}`)
    }
  }
  while (stack.length) {
    const key = stack.pop()
    if (visited.has(key)) continue
    visited.add(key)
    const [x, y] = key.split(',').map(Number)
    tiles.add(`${x},${y}`)
    for (const pk of (prev.get(key) ?? [])) stack.push(pk)
  }

  if (verbose) console.log('Part 2 :\n--------')
  yield tiles.size
})
