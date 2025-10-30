const { client } = require("../index")
const db = require("../lib/database")
const { sendLevelUpNotif } = require("../lib/levelUpNotification")
const { log, warn } = require("../lib/log")

client.on("messageCreate", async (data) => {
    if (data.author.bot) return

    if (data.content.startsWith(process.env.COMMAND_PREFIX)) {
        const args = data.content.replace(process.env.COMMAND_PREFIX, ``).split(" ")
        const commandName = args.shift()
        const command = client.commands.get(commandName)
        if (command) {
            command.execute(args, data)
            log(`${data.content} was ran by ${data.author.username}`)
        }
        else {
            warn(`Unknown command ${commandName} (${data.content}) was ran by ${data.author.username}`)
            const replyMessage = await data.reply(`Unknown command: \`${commandName}\``)
            setTimeout(replyMessage.delete, 5000);
        }
        return
    }

    const user = data.author
    let dbUser = db.get("SELECT * FROM guildUser WHERE userId = ? AND guildId = ?", [user.id, data.guildId])

    //create new user if not in db
    if (!dbUser) {
        db.run("INSERT INTO guildUser (userId, guildId, username, level, exp, voiceSeconds, messageTimestamps) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [user.id, data.guildId, data.author.username, 1, 0, 0, '[]']
        )
        dbUser = {
            userId: user.id,
            guildId: data.guildId,
            level: 1,
            exp: 0,
            messageTimestamps: []
        }
    } else {
        dbUser.messageTimestamps = JSON.parse(dbUser.messageTimestamps)
    }

    const rng = Math.random()
    let newLevel = dbUser.level
    let newExp = dbUser.exp
    const userMessages = dbUser.messageTimestamps
    userMessages.push(data.createdTimestamp)

    if (rng <= 0.33) {
        newExp += 3
        if (newExp >= newLevel * 33) {
            newLevel++
            newExp = 0
        }
    }


    db.run(
        "UPDATE guildUser SET level = ?, exp = ?, messageTimestamps = ?, lastActiveTextChannel = ? WHERE userId = ? AND guildId = ?",
        [newLevel, newExp, JSON.stringify(userMessages), data.channelId, user.id, data.guildId]
    )

    if (newLevel > dbUser.level) sendLevelUpNotif(user.id, data.guildId) // send level up notification
})