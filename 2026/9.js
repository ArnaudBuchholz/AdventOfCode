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

  const grid = resolveStep1(lines)
  if (verbose) {
    console.log('resolveStep1')
    console.log(grid.map(line => line.join('')).join('\n'))
  }

  yield time(grid)
})
