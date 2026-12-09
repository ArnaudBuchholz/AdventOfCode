require('../challenge')(function * ({
  lines,
  verbose
}) {
  const printTimes = {
    '|': 2,
    '-': 3,
    F: 5,
    7: 7,
    L: 11,
    J: 13
  }

  const width = lines[0].length
  const height = lines.length
  const toCellOffset = (x, y) => y * width + x
  const printTime = (x, y, trace) => printTimes[trace] * (1 + y + 1000 * x)

  const resolveStep1 = (lines) => {
    const grid = [...lines.map(line => line.split(''))]
    if (grid[0][0] === '.') {
      grid[0][0] = 'F'
    }
    if (grid[0][width - 1] === '.') {
      grid[0][width - 1] = '7'
    }
    if (grid[height - 1][0] === '.') {
      grid[height - 1][0] = 'L'
    }
    if (grid[height - 1][width - 1] === '.') {
      grid[height - 1][width - 1] = 'J'
    }
    let modified = true
    while (modified) {
      modified = false
      for (let x = 0; x < width; ++x) {
        for (let y = 0; y < height; ++y) {
          if (grid[y][x] === '.') {
            const left = grid[y][x - 1] ?? '#'
            const leftForced = '-FL'.includes(left) ? 1 : 0
            const leftForbidden = '#|7J'.includes(left) ? 1 : 0
            const right = grid[y][x + 1] ?? '#'
            const rightForced = '-7J'.includes(right) ? 1 : 0
            const rightForbidden = '#|FL'.includes(right) ? 1 : 0
            const up = grid[y - 1]?.[x] ?? '#'
            const upForced = '|7F'.includes(up) ? 1 : 0
            const upForbidden = '#-JL'.includes(up) ? 1 : 0
            const down = grid[y + 1]?.[x] ?? '#'
            const downforced = '|JL'.includes(down) ? 1 : 0
            const downForbidden = '#-7F'.includes(down) ? 1 : 0
            let trace
            const forcedCount = leftForced + rightForced + upForced + downforced
            const forbiddenCount = leftForbidden + rightForbidden + upForbidden + downForbidden
            if (forcedCount === 2) {
              if (leftForced && rightForced) {
                trace = '-'
              } else if (upForced && downforced) {
                trace = '|'
              } else if (leftForced && upForced) {
                trace = 'J'
              } else if (leftForced && downforced) {
                trace = '7'
              } else if (rightForced && upForced) {
                trace = 'L'
              } else if (rightForced && downforced) {
                trace = 'F'
              }
            } else if (forbiddenCount === 2) {
              if (upForbidden && downForbidden) {
                trace = '-'
              } else if (leftForbidden && rightForbidden) {
                trace = '|'
              } else if (rightForbidden && downForbidden) {
                trace = 'J'
              } else if (rightForbidden && upForbidden) {
                trace = '7'
              } else if (leftForbidden && downForbidden) {
                trace = 'L'
              } else if (leftForbidden && upForbidden) {
                trace = 'F'
              }
            }
            if (trace) {
              grid[y][x] = trace
              modified = true
            }
          }
        }
      }
    }
    return grid
  }

  const time = (grid) => {
    let time = 0
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const trace = grid[y][x]
        if (printTimes[trace]) time += printTime(x, y, trace)
      }
    }
    return time
  }

  const connects = {
    '|': ['up', 'down'],
    '-': ['left', 'right'],
    F: ['down', 'right'],
    7: ['down', 'left'],
    L: ['up', 'right'],
    J: ['up', 'left']
  }
  const dirs = ['left', 'right', 'up', 'down']

  // The shapes a single '.' cell could still be, given its resolved
  // neighbours / edges / obstructions.
  const optionsAt = (grid, x, y) => {
    const left = grid[y][x - 1] ?? '#'
    const right = grid[y][x + 1] ?? '#'
    const up = grid[y - 1]?.[x] ?? '#'
    const down = grid[y + 1]?.[x] ?? '#'
    const forced = {
      left: '-FL'.includes(left),
      right: '-7J'.includes(right),
      up: '|7F'.includes(up),
      down: '|JL'.includes(down)
    }
    const forbidden = {
      left: '#|7J'.includes(left),
      right: '#|FL'.includes(right),
      up: '#-JL'.includes(up),
      down: '#-7F'.includes(down)
    }
    return Object.keys(connects).filter(shape => {
      const on = connects[shape]
      // a connected direction may not be forbidden
      if (on.some(d => forbidden[d])) return false
      // a forced direction must be among the connected ones
      if (dirs.some(d => forced[d] && !on.includes(d))) return false
      return true
    })
  }

  // The single most-constrained '.' cell, for branching. Scans once and
  // short-circuits: 0 options = dead end, 1 option = forced (can't beat it).
  const pickCell = (grid) => {
    let best = null
    for (let y = 0; y < height; ++y) {
      for (let x = 0; x < width; ++x) {
        if (grid[y][x] !== '.') continue
        const options = optionsAt(grid, x, y)
        if (options.length <= 1) return [x, y, options]
        if (!best || options.length < best[2].length) best = [x, y, options]
      }
    }
    return best
  }

  const resolveStep2 = (lines) => {
    const isTrace = s => printTimes[s] !== undefined
    const connectsRight = s => '-FL'.includes(s)
    const connectsLeft = s => '-7J'.includes(s)
    const connectsUp = s => '|LJ'.includes(s)
    const connectsDown = s => '|F7'.includes(s)

    // 'premature' = a closed loop exists while '.' remain (or multiple loops),
    // 'solved' = every cell resolved into one single loop, 'ok' = keep going.
    const loopState = (grid) => {
      const groupParent = []
      const findGroupRoot = (cellOffset) => {
        while (groupParent[cellOffset] !== cellOffset) {
          groupParent[cellOffset] = groupParent[groupParent[cellOffset]]
          cellOffset = groupParent[cellOffset]
        }
        return cellOffset
      }
      let freeCellsRemaining = 0
      for (let y = 0; y < height; ++y) {
        for (let x = 0; x < width; ++x) {
          const cell = grid[y][x]
          if (cell === '.') {
            ++freeCellsRemaining
          } else if (isTrace(cell)) {
            groupParent[toCellOffset(x, y)] = toCellOffset(x, y)
          }
        }
      }
      let cycle = false
      const checkIfGroupsAreLinked = (cellOffsetA, cellOffsetB) => {
        const rootOffsetA = findGroupRoot(cellOffsetA)
        const rootOffsetB = findGroupRoot(cellOffsetB)
        if (rootOffsetA === rootOffsetB) {
          cycle = true
        } else {
          groupParent[rootOffsetA] = rootOffsetB
        }
      }
      for (let y = 0; y < height; ++y) {
        for (let x = 0; x < width; ++x) {
          const cell = grid[y][x]
          if (!isTrace(cell)) {
            continue
          }
          const right = grid[y][x + 1]
          if (isTrace(right) && connectsRight(cell) && connectsLeft(right)) {
            checkIfGroupsAreLinked(toCellOffset(x, y), toCellOffset(x + 1, y))
          }
          const down = grid[y + 1]?.[x]
          if (isTrace(down) && connectsDown(cell) && connectsUp(down)) {
            checkIfGroupsAreLinked(toCellOffset(x, y), toCellOffset(x, y + 1))
          }
        }
      }
      if (cycle && freeCellsRemaining) {
        return 'premature'
      }
      if (!freeCellsRemaining) {
        const roots = new Set()
        for (let y = 0; y < height; ++y) {
          for (let x = 0; x < width; ++x) {
            if (isTrace(grid[y][x])) {
              roots.add(findGroupRoot(toCellOffset(x, y)))
            }
          }
        }
        return roots.size === 1 ? 'solved' : 'premature'
      }
      return 'ok'
    }

    const search = (grid) => {
      const state = loopState(grid)
      if (state === 'premature') return null
      if (state === 'solved') return grid
      const [x, y, shapes] = pickCell(grid)
      for (const shape of shapes) {
        const next = grid.map(row => row.slice())
        next[y][x] = shape
        const result = search(next)
        if (result) return result
      }
      return null
    }

    return search(resolveStep1(lines))
  }

  const grid = resolveStep1(lines)
  if (verbose) {
    console.log('resolveStep1')
    console.log(grid.map(line => line.join('')).join('\n'))
  }

  yield time(grid)

  const loop = resolveStep2(lines)
  if (verbose) {
    console.log('resolveStep2')
    console.log(loop.map(line => line.join('')).join('\n'))
  }

  yield time(loop)
})
