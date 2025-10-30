const { client } = require("..")
const db = require("./database")
const { getUserLevelCard } = require("./getUserLevelCard")
const { log } = require("./log")

async function sendLevelUpNotif(userId, guildId) {
    const dbGuild = db.get("SELECT notificationChannel FROM guild WHERE guildId = ?", [guildId])
    const dbUser = db.get("SELECT level, lastActiveTextChannel, username FROM guildUser WHERE guildId = ? AND userId = ?", [guildId, userId])
    if (!dbUser) return

    const oldLevel = (dbUser.level || 1) - 1
    const userMention = `<@${userId}>`

    const channelId = dbGuild?.notificationChannel || dbUser.lastActiveTextChannel
    if (!channelId) return

    const channel = await client.channels.fetch(channelId).catch(() => null)
    if (!channel) return

    let userCardBuffer = await getUserLevelCard(userId, guildId)

    channel.send({
        content: `${userMention} has __leveled up__! (**${oldLevel}** → **${dbUser.level}**)\n-# You need ${dbUser.level * 33} XP to level up again!`,
        embeds: [{
            color: 0x00ff6c,
            image: { url: "attachment://card.png" }
        }],
        files: [{
            attachment: userCardBuffer,
            name: "card.png"
        }]
    })

    log(`${dbUser.username} Leveled from ${oldLevel} to ${dbUser.level}!`)
}

module.exports = { sendLevelUpNotif }
