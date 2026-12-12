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

  const roomT = rooms.T
  const height = roomT.recursive.length
  const width = roomT.recursive[0].length

  if (verbose) {
    for (const [id, room] of Object.entries(rooms)) {
      console.log(`Room "${id}":`)
      console.log()
      console.log(room.recursive.join('\n'))
      console.log()
      console.log(room.mundane.join('\n'))
      console.log()
    }
    console.log('width=', width, 'height=', height)
  }
})
