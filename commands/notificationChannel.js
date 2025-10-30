const db = require("../lib/database")
const discord = require("discord.js")

module.exports = {
    data: {
        name: "setnotification",
        aliases: ["setnotif", "notifchannel", "notification", "sn"],
        description: "Set, update, or remove the server's notification channel",
        help: `\`${process.env.COMMAND_PREFIX}setnotification [#channel]\`: Sets the notification channel\n\`${process.env.COMMAND_PREFIX}setnotification remove\`: Removes the current notification channel`
    },

    /**
     * @param {string[]} args 
     * @param {discord.Message} msgEvent 
     */
    execute: async (args, msgEvent) => {
        if (!msgEvent.member.permissions.has("ManageGuild"))
            return msgEvent.reply("You need the **Manage Server** permission to use this.")

        const guildId = msgEvent.guildId
        const guildName = msgEvent.guild.name
        const dbGuild = db.get("SELECT * FROM guild WHERE guildId = ?", [guildId])

        if (args[0]?.toLowerCase() === "remove") {
            if (!dbGuild)
                return msgEvent.reply("There's no notification channel set for this server.")
            db.run("UPDATE guild SET notificationChannel = '' WHERE guildId = ?", [guildId])
            return msgEvent.reply("Removed the notification channel for this server.")
        }

        const channel = msgEvent.mentions.channels.first()
        if (!channel)
            return msgEvent.reply("Please mention a channel to set as the notification channel.")

        if (!dbGuild)
            db.run(
                "INSERT INTO guild (guildId, guildName, statChannels, statsEmbed, notificationChannel) VALUES (?, ?, ?, ?, ?)",
                [guildId, guildName, "{}", "", channel.id]
            )
        else
            db.run(
                "UPDATE guild SET notificationChannel = ? WHERE guildId = ?",
                [channel.id, guildId]
            )

        msgEvent.reply(`Set the notification channel to ${channel.toString()}!`)
    }
}
