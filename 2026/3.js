require('../challenge')(function * ({
  lines,
  isSample,
  assert
}) {
  const countSquares = (lines) => {
    const width = lines[0].length
    let count = 0
    for (let y = 0; y < lines.length; ++y) {
      for (let x0 = 0; x0 < width - 1; ++x0) {
        if (lines[y][x0] !== '#') {
          continue
        }
        for (let x1 = x0 + 1; x1 < width; ++x1) {
          if (lines[y][x1] !== '#') {
            continue
          }
          const size = x1 - x0
          if (lines[y + size] && lines[y + size][x0] === '#' && lines[y + size][x1] === '#') {
            ++count
          }
        }
      }
    }
    return count
  }

  const countRotatedSquares = (lines) => {
    const width = lines[0].length
    const height = lines.length
    let count = 0
    for (let y = 0; y < lines.length; ++y) {
      for (let x = 0; x < width - 1; ++x) {
        if (lines[y][x] !== '#') {
          continue
        }
        for (let dx = 1; dx < width - x; ++dx) {
          for (let dy = 1; dy < height - y; ++dy) {
            if (!lines[y + dy] || lines[y + dy][x + dx] !== '#') {
              continue
            }
            if ((lines[y + dy + dx] && lines[y + dy + dx][x + dx - dy] === '#') &&
              (lines[y + dx] && lines[y + dx][x - dy] === '#')) {
              ++count
            }
          }
        }
      }
    }
    return count + countSquares(lines)
  }

  if (isSample) {
    assert.equal(countSquares(`
#.###
.##.#
##.##
.#.#.
.##.#`.split('\n').splice(1)), 1)
    assert.equal(countSquares(`
#...#..
.......
..#...#
.......
#...#..
.......
..#...#`.split('\n').splice(1)), 2)
    assert.equal(countSquares(`
.##..
.##.#
.....
#.##.
..##.`.split('\n').splice(1)), 2)
    assert.equal(countSquares(`
#.#.#
.....
#.#.#
.....
#.#.#`.split('\n').splice(1)), 5)
    assert.equal(countSquares(`
#####
#####
#####
#####
#####`.split('\n').splice(1)), 30)

    assert.equal(countRotatedSquares(`
#...#
.....
.....
.....
#...#`.split('\n').splice(1)), 1)
    assert.equal(countRotatedSquares(`
.#...
....#
.....
#....
...#.`.split('\n').splice(1)), 1)
    assert.equal(countRotatedSquares(`
..#..
.....
#...#
.....
..#..`.split('\n').splice(1)), 1)
    assert.equal(countRotatedSquares(`
....#..
.......
#......
.......
......#
.......
..#....`.split('\n').splice(1)), 1)
    assert.equal(countRotatedSquares(`
#..#..#
.......
.......
#..#..#
.......
.......
#..#..#`.split('\n').splice(1)), 6)
    assert.equal(countRotatedSquares(`
..#....
....#..
.#....#
...#...
#....#.
..#....
....#..`.split('\n').splice(1)), 6)
    assert.equal(countRotatedSquares(`
#.###
.##.#
##.##
.#.#.
.##.#`.split('\n').splice(1)), 5)
    assert.equal(countRotatedSquares(`
#######
#######
#######
#######
#######
#######
#######`.split('\n').splice(1)), 196)
  }

  yield countSquares(lines)
  yield countRotatedSquares(lines)
})
