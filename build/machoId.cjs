// Gives the Mac app its own program ID.
//
// Every app built from the same Electron release carries the same LC_UUID, copied from Electron's
// prebuilt binary. macOS looks an app up by that ID when it asks about devices on the local network,
// so the reader's "Allow" could be saved for some other Electron app, leaving this one blocked from an
// AI server on the home network with nothing to turn on. Apple asks for a unique ID:
// https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy
//
// The ID comes from the bundle identifier, so it stays the same from one version to the next.

const { createHash } = require('node:crypto')
const { closeSync, openSync, readSync, writeSync } = require('node:fs')

const MH_MAGIC_64 = 0xfeedfacf
const HEADER_SIZE = 32
const LC_UUID = 0x1b

/** A valid (name-based) UUID for this bundle identifier. */
function programId(bundleId) {
  const id = createHash('sha256').update(bundleId).digest().subarray(0, 16)
  id[6] = (id[6] & 0x0f) | 0x50
  id[8] = (id[8] & 0x3f) | 0x80
  return id
}

/** Replace the ID inside a single-architecture executable. Sign the app afterwards. */
function setProgramId(executable, bundleId) {
  const file = openSync(executable, 'r+')
  try {
    const header = Buffer.alloc(HEADER_SIZE)
    readSync(file, header, 0, HEADER_SIZE, 0)
    if (header.readUInt32LE(0) !== MH_MAGIC_64) throw new Error(`${executable} is not a 64-bit, single-architecture Mac program.`)
    const commands = Buffer.alloc(header.readUInt32LE(20))
    readSync(file, commands, 0, commands.length, HEADER_SIZE)
    for (let at = 0, left = header.readUInt32LE(16); left > 0 && at + 8 <= commands.length; left--) {
      if (commands.readUInt32LE(at) === LC_UUID) {
        writeSync(file, programId(bundleId), 0, 16, HEADER_SIZE + at + 8)
        return
      }
      at += commands.readUInt32LE(at + 4)
    }
    throw new Error(`${executable} has no program ID to replace.`)
  } finally {
    closeSync(file)
  }
}

module.exports = { programId, setProgramId }
