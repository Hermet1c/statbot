const sharp = require("sharp")
const db = require("./database")
const { client } = require("..")
const { log } = require("./log")

async function getUserLevelCard(userId, guildId) {
    const dbUser = await db.get("SELECT * FROM guildUser WHERE userId = ? AND guildId = ?", [userId, guildId]) //there is probably a better name instead of dbUser
    if (!dbUser) throw new Error("user not found")

    const user = await client.users.fetch(userId)

    log(`Creating user card for ${user.displayName}`)

    const pfpBuffer = await (await fetch(user.avatarURL())).arrayBuffer()


    const level = dbUser.level || 0
    const exp = dbUser.exp || 0
    const username = dbUser.username || "Unknown User"
    const voiceMinutes = ((dbUser.voiceSeconds || 0) / 60).toFixed(1)

    const cardWidth = 800
    const cardHeight = 240

    const base = await sharp({
        create: {
            width: cardWidth,
            height: cardHeight,
            channels: 4,
            background: "#1e1e2d7f"
        }
    })
        .png()
        .toBuffer()

    const totalExpForLevel = Math.max(1, level * 33)
    const rawWidth = Math.floor((exp / totalExpForLevel) * 650)
    const progressWidth = Math.min(Math.max(rawWidth, 1), 650)

    const progressCompleted = await sharp({
        create: {
            width: progressWidth,
            height: 30,
            channels: 4,
            background: "#00bcd4"
        }
    })
        .png()
        .toBuffer()

    const progressBar = await sharp({
        create: {
            width: 700,
            height: 30,
            channels: 4,
            background: "#2c2c47"
        }
    })
        .composite([{ input: progressCompleted, top: 0, left: 0 }])
        .png()
        .toBuffer()

    const textSvg = `
    <svg width="${cardWidth}" height="${cardHeight}">
      <style>
        .title { fill: #fff; font-size: 36px; font-weight: bold; font-family: sans-serif; }
        .stat { fill: #aaa; font-size: 28px; font-family: sans-serif; }
      </style>
      <text x="180" y="80" class="title">${username}</text>
      <text x="180" y="120" class="stat">Level: ${level}  |  XP: ${exp}/${level * 33}</text>
      <text x="180" y="160" class="stat">Voice minutes: ${voiceMinutes}</text>
      <text x="700" y="${cardHeight - 70}" class="stat">${Math.floor((exp / (level * 33)) * 100)}%</text>
    </svg>
  `
    const textBuffer = Buffer.from(textSvg)

    const avatar = await sharp(pfpBuffer)
        .resize(100, 100)
        .composite([{
            input: Buffer.from(
                `<svg><circle cx="50" cy="50" r="50" fill="white"/></svg>`
            ),
            blend: "dest-in"
        }])
        .png()
        .toBuffer()

    const finalBuffer = await sharp(base)
        .composite([
            { input: avatar, top: 50, left: 50 },
            { input: textBuffer, top: 0, left: 0 },
            { input: progressBar, top: cardHeight - 60, left: 50 }
        ])
        .png()
        .toBuffer()

    return finalBuffer
}

module.exports = { getUserLevelCard }
