const { client } = require("../index")
const db = require("../lib/database")
const { sendLevelUpNotif } = require("../lib/levelUpNotification")
const { log } = require("../lib/log")

const voiceChannelMap = new Map()
client.on("voiceStateUpdate", async (oldState, newState) => {
    const member = newState.member || oldState.member
    if (!member || member.user.bot) return

    const guildId = member.guild.id
    let dbUser = await db.get("SELECT * FROM guildUser WHERE userId = ? AND guildId = ?", [member.id, guildId])

    if (!dbUser) {
        await db.run(
            "INSERT INTO guildUser (userId, guildId, username, level, exp, voiceSeconds, messageTimestamps) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [member.id, guildId, member.user.username, 1, 0, 0, "[]"]
        )
        dbUser = { userId: member.id, guildId, level: 1, exp: 0, voiceSeconds: 0, messageTimestamps: [] }
    }

    const joined = !oldState.channel && newState.channel
    const left = oldState.channel && !newState.channel

    if (joined) {
        voiceChannelMap.set(member.id, Math.floor(Date.now() / 1000))
        log(`${member.user.username} joined voice`)
    }

    if (left && voiceChannelMap.has(member.id)) {
        const joinTime = voiceChannelMap.get(member.id)
        const now = Math.floor(Date.now() / 1000)
        const voiceSeconds = (dbUser.voiceSeconds || 0) + (now - joinTime)

        let newExp = dbUser.exp + Math.floor((now - joinTime) / 30) // 2 xp per min
        let newLevel = dbUser.level
        newExp += voiceSeconds
        if (newExp >= newLevel * 33) {
            newLevel++
            newExp = 0
        }

        await db.run(
            "UPDATE guildUser SET voiceSeconds = ?, exp = ?, level = ? WHERE userId = ? AND guildId = ?",
            [voiceSeconds, newExp, newLevel, member.id, guildId]
        )

        if (newLevel > dbUser.level) sendLevelUpNotif(user.id, data.guildId) // send level up notification

        voiceChannelMap.delete(member.id)
        log(`${member.user.username} left voice, +${now - joinTime}s`)
    }
})
