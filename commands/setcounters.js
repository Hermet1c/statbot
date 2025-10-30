const db = require("../lib/database")
const discord = require("discord.js")

module.exports = {
    data: {
        name: "counter",
        aliases: ["setcounter", "setcounters", "counters", "sc"],
        description: "Link or remove a channel counter",
        help: `\`${process.env.COMMAND_PREFIX}counter <type> #channel <template>\`: Sets a counter channel\n\`${process.env.COMMAND_PREFIX}counter remove <type|#channel>\`: Removes a counter\n\n**Types:** \`member\`, \`bot\`, \`total\`\n**Template Example:** \`Members: :value:\``
    },

    /**
     * @param {string[]} args 
     * @param {discord.Message} msgEvent 
     */
    execute: async (args, msgEvent) => {
        if (!msgEvent.member.permissions.has("ManageGuild"))
            return msgEvent.reply("you need the **Manage Server** permission to use this")

        const type = args[0]?.toLowerCase()
        const channel = msgEvent.mentions.channels.first()
        const textTemplate = args.slice(2).join(" ") || ""

        const validTypes = ["member", "bot", "total", "remove"]
        if (!validTypes.includes(type))
            return msgEvent.reply("Unknown stats type. Use `member`, `bot`, `total`, or `remove`.")

        const guildId = msgEvent.guild.id
        let dbGuild = db.get("SELECT * FROM guild WHERE guildId = ?", [guildId])
        if (!dbGuild) {
            const guildName = msgEvent.guild.name
            db.run("INSERT INTO guild (guildId, guildName, statChannels, statsEmbed) VALUES (?,?,?,?)", [guildId, guildName, "{}", ""])
            dbGuild = db.get("SELECT * FROM guild WHERE guildId = ?", [guildId])
        }

        const statChannels = dbGuild ? JSON.parse(dbGuild.statChannels) : {}

        if (type === "remove") {
            if (!args[1])
                return msgEvent.reply("specify what to remove (like `member`, `bot`, `total`, or mention a channel)")

            const target = args[1].toLowerCase()
            let removed = false

            if (target === "member" && statChannels.memberCount) {
                delete statChannels.memberCount
                removed = true
            } else if (target === "bot" && statChannels.botCount) {
                delete statChannels.botCount
                removed = true
            } else if (target === "total" && statChannels.totalMemberCount) {
                delete statChannels.totalMemberCount
                removed = true
            } else if (channel) {
                for (const key in statChannels) {
                    if (statChannels[key].channelId === channel.id) {
                        delete statChannels[key]
                        removed = true
                    }
                }
            }

            if (!removed) return msgEvent.reply("no matching counter found to remove")

            db.run("UPDATE guild SET statChannels = ? WHERE guildId = ?", [JSON.stringify(statChannels), guildId])
            return msgEvent.reply(`Removed counter for ${args[1]}!`)
        }

        if (!channel)
            return msgEvent.reply("please mention a channel")

        if (!textTemplate.includes(":value:"))
            return msgEvent.reply("your template must include `:value:` where the number will go")

        if (type === "member") statChannels.memberCount = { channelId: channel.id, textTemplate }
        if (type === "bot") statChannels.botCount = { channelId: channel.id, textTemplate }
        if (type === "total") statChannels.totalMemberCount = { channelId: channel.id, textTemplate }

        db.run("UPDATE guild SET statChannels = ? WHERE guildId = ?", [JSON.stringify(statChannels), guildId])

        await msgEvent.reply(`Set **${type} count** channel to ${channel} with template \`${textTemplate}\`!`)
    }
}
