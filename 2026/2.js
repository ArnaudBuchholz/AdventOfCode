require('../challenge')(function * ({
  lines,
  isSample,
  assert,
  verbose
}) {
  const waypoints = 'roygbv'

  const distance = (program) => {
    let result = 0
    let pos = 0
    for (const next of program) {
      const nextPos = waypoints.indexOf(next)
      if (nextPos > pos) {
        result += nextPos - pos
      } else {
        result += waypoints.length - pos + nextPos
      }
      pos = nextPos
    }
    return result
  }

  const rearrange = (program) => {
    const groupedWaypoints = waypoints.split('')
      .map((color) => ''.padEnd(program.split(color).length - 1, color))
    return [
      groupedWaypoints[0], // starts with r
      ...groupedWaypoints.splice(1).reverse() // the rest, reverted
    ].join('')
  }

  if (isSample) {
    assert.equal(distance('obbvb'), 16)
    assert.equal(distance('roygbv'), 11)
    assert.equal(distance('vbgyor'), 30)
    assert.equal(distance('vvvvvv'), 35)

    assert.equal(rearrange('rybryb'), 'rrbbyy')
    assert.equal(distance(rearrange('rybryb')), 32)
    assert.equal(rearrange('vrvbvg'), 'rvvvbg')
    assert.equal(distance(rearrange('groovyyoyo')), 55)
    // assert.equal(distance(updateProgram('vrvroygbvroygbvroygbvbvg')), 103) wrong ?
  } else {
    yield distance(lines[0])
    yield distance(rearrange(lines[0]))
  }
})
