require('../challenge')(function * ({
  lines,
  verbose
}) {
  const rooms = {}

  let currentRoom
  for (const line of lines) {
    if (!line.trim()) {
      continue
    }
    if (line.startsWith('Room "')) {
      const [, id] = /Room "([^"])":/.exec(line)
      currentRoom = {
        id,
        recursive: [],
        mundane: []
      }
      rooms[id] = currentRoom
      continue
    }
    if (line.includes('.') || line.includes('#')) {
      currentRoom.mundane.push(line)
    } else {
      currentRoom.recursive.push(line)
    }
  }

  function computeConnectivity (grid) {
    const height = grid.length
    const width = grid[0].length
    const cx = Math.floor(width / 2)
    const cy = Math.floor(height / 2)
    const doors = { N: { y: 0, x: cx }, S: { y: height - 1, x: cx }, W: { y: cy, x: 0 }, E: { y: cy, x: width - 1 } }
    const connectivity = {}
    for (const [dir, start] of Object.entries(doors)) {
      connectivity[dir] = {}
      const dist = new Map()
      dist.set(`${start.x},${start.y}`, 0)
      const queue = [start]
      while (queue.length) {
        const { x, y } = queue.shift()
        const d = dist.get(`${x},${y}`)
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
          if (grid[ny][nx] === '#') continue
          const key = `${nx},${ny}`
          if (dist.has(key)) continue
          dist.set(key, d + 1)
          queue.push({ x: nx, y: ny })
        }
      }
      for (const [otherDir, otherDoor] of Object.entries(doors)) {
        if (otherDir === dir) continue
        const key = `${otherDoor.x},${otherDoor.y}`
        if (dist.has(key)) {
          connectivity[dir][otherDir] = dist.get(key)
        }
      }
    }
    return connectivity
  }

  for (const room of Object.values(rooms)) {
    room.connectivity = computeConnectivity(room.mundane)
  }

  const CROSS = {
    N: (x, y) => ({ x, y: y - 1, dir: 'S' }),
    S: (x, y) => ({ x, y: y + 1, dir: 'N' }),
    W: (x, y) => ({ x: x - 1, y, dir: 'E' }),
    E: (x, y) => ({ x: x + 1, y, dir: 'W' })
  }

  function computeRecursiveConnectivity (recursiveGrid) {
    const rh = recursiveGrid.length
    const rw = recursiveGrid[0].length
    const cx = Math.floor(rw / 2)
    const cy = Math.floor(rh / 2)
    const outer = { N: `${cx},0,N`, S: `${cx},${rh - 1},S`, W: `0,${cy},W`, E: `${rw - 1},${cy},E` }
    const connectivity = {}
    for (const [outerDir, startKey] of Object.entries(outer)) {
      connectivity[outerDir] = {}
      const dist = new Map([[startKey, 0]])
      const queue = [{ key: startKey, d: 0 }]
      while (queue.length) {
        queue.sort((a, b) => a.d - b.d)
        const { key, d } = queue.shift()
        if (d > dist.get(key)) continue
        const [xs, ys, dir] = key.split(',')
        const x = +xs
        const y = +ys
        const roomConn = rooms[recursiveGrid[y][x]].connectivity
        for (const [toDir, cost] of Object.entries(roomConn[dir] || {})) {
          const nextKey = `${x},${y},${toDir}`
          const newDist = d + cost
          if (!dist.has(nextKey) || newDist < dist.get(nextKey)) {
            dist.set(nextKey, newDist)
            queue.push({ key: nextKey, d: newDist })
          }
        }
        const neighbor = CROSS[dir](x, y)
        if (neighbor.x >= 0 && neighbor.x < rw && neighbor.y >= 0 && neighbor.y < rh) {
          const nextKey = `${neighbor.x},${neighbor.y},${neighbor.dir}`
          const newDist = d + 1
          if (!dist.has(nextKey) || newDist < dist.get(nextKey)) {
            dist.set(nextKey, newDist)
            queue.push({ key: nextKey, d: newDist })
          }
        }
      }
      for (const [otherDir, otherKey] of Object.entries(outer)) {
        if (otherDir === outerDir) continue
        if (dist.has(otherKey)) connectivity[outerDir][otherDir] = dist.get(otherKey)
      }
    }
    return connectivity
  }

  for (let expansion = 0; expansion < 9; expansion++) {
    const next = Object.fromEntries(
      Object.entries(rooms).map(([id, room]) => [id, computeRecursiveConnectivity(room.recursive)])
    )
    for (const [id, conn] of Object.entries(next)) rooms[id].connectivity = conn
  }
  yield rooms.T.connectivity.W.E
})
