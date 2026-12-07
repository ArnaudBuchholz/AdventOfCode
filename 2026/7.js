require('../challenge')(function * ({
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
})
