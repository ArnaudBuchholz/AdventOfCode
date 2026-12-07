const { init } = require('z3-solver')

require('../challenge')(async function * ({
  lines,
  assert,
  verbose
}) {
  const locations = {}
  const knownLocationIds = new Set()

  for (const line of lines) {
    const isAt = /(\w+) is at ([-+0-9]+),([-+0-9]+)/.exec(line)
    if (isAt) {
      const [, id, rawX, rawY] = isAt
      locations[id] = { id, known: true, x: Number(rawX), y: Number(rawY) }
      knownLocationIds.add(id)
      continue
    }
    const isFrom = /(\w+) is ([-+0-9]+),([-+0-9]+) from (\w+)/.exec(line)
    if (isFrom) {
      const [, id, rawX, rawY, from] = isFrom
      locations[id] = { id, offsetX: Number(rawX), offsetY: Number(rawY), from }
      continue
    }
    const isBetween = /(\w+) is between (\w+) and (\w+)/.exec(line)
    if (isBetween) {
      const [, id, id1, id2] = isBetween
      locations[id] = { id, between: [id1, id2] }
      continue
    }
    assert.ok(false)
  }

  if (verbose) {
    console.log(locations)
  }

  const getDependentIds = (location) => {
    if (location.from) {
      return [location.from]
    }
    if (location.between) {
      return location.between
    }
    return []
  }

  const shovel = locations.SHOVEL
  const locationIdsToResolve = new Set(['SHOVEL'])

  while (locationIdsToResolve.size) {
    for (const locationId of locationIdsToResolve) {
      const dependentIds = getDependentIds(locations[locationId])
      let allKnown = true
      for (const dependentId of dependentIds) {
        if (!knownLocationIds.has(dependentId)) {
          locationIdsToResolve.add(dependentId)
          allKnown = false
        }
      }
      if (allKnown) {
        const location = locations[locationId]
        const knownLocations = dependentIds.map(dependentId => locations[dependentId])
        if (location.between) {
          assert.strictEqual(knownLocations.length, 2, `location ${locationId} has between`)
          location.x = (knownLocations[0].x + knownLocations[1].x) / 2
          location.y = (knownLocations[0].y + knownLocations[1].y) / 2
        } else {
          assert.strictEqual(knownLocations.length, 1)
          assert.ok(location.offsetX || location.offsetY, `location ${locationId} has offsets`)
          location.x = knownLocations[0].x + location.offsetX
          location.y = knownLocations[0].y + location.offsetY
        }
        locationIdsToResolve.delete(locationId)
        knownLocationIds.add(locationId)
      }
    }
  }

  if (verbose) {
    console.log(locations)
  }
  yield `${shovel.x},${shovel.y}`

  // X does not appear in the left but rather as dependencies
  // Use z3 solver to resolve multiple equations with unknowns
  const { Context } = await init()
  const { Solver, Real } = Context('2026/7')
  const solver = new Solver()

  const memoizedCoordsPerLocationId = {}
  const coord = id => (memoizedCoordsPerLocationId[id] ??= { x: Real.const(`${id}_x`), y: Real.const(`${id}_y`) })

  for (const line of lines) {
    let match
    if ((match = /(\w+) is at ([-+0-9]+),([-+0-9]+)/.exec(line))) {
      const [, a, px, py] = match
      // "a is at px,py": a sits at a fixed point -> a.x = px and a.y = py
      solver.add(coord(a).x.eq(Number(px)), coord(a).y.eq(Number(py)))
    } else if ((match = /(\w+) is ([-+0-9]+),([-+0-9]+) from (\w+)/.exec(line))) {
      const [, a, dx, dy, b] = match
      // "a is dx,dy from b": a is b shifted by the offset -> a.x = b.x + dx, a.y = b.y + dy
      solver.add(coord(a).x.eq(coord(b).x.add(Number(dx))), coord(a).y.eq(coord(b).y.add(Number(dy))))
    } else {
      const [, c, a, b] = /(\w+) is between (\w+) and (\w+)/.exec(line)
      // "c is between a and b": c is the midpoint -> c = (a + b) / 2, written as
      // 2c = a + b to keep it multiplication rather than (fractional) division
      solver.add(coord(c).x.mul(2).eq(coord(a).x.add(coord(b).x)), coord(c).y.mul(2).eq(coord(a).y.add(coord(b).y)))
    }
  }

  if (memoizedCoordsPerLocationId.X) {
    assert.equal(await solver.check(), 'sat')
    const model = solver.model()
    const int = node => Number(model.eval(node).toString())
    yield `${int(coord('X').x)},${int(coord('X').y)}`
  }
})
