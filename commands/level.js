const db = require("../lib/database")
const { getUserLevelCard } = require("../lib/getUserLevelCard")
const discord = require("discord.js")
const { error } = require("../lib/log")

module.exports = {
    data: {
        name: "level",
        aliases: ["levels", "lvl", "exp", "xp"],
        description: "Get the levels of a user or yourself",
        help: `\`${process.env.COMMAND_PREFIX}level\`: Displays your level card\n\`${process.env.COMMAND_PREFIX}level [@user]\`: Displays another user's level card`
    },

    /**
     * @param {string[]} args 
     * @param {discord.Message} msgEvent 
     */
    execute: async (args, msgEvent) => {
        let target = msgEvent.author
        if (args[0]) {
            const mention = msgEvent.mentions.users.first()
            if (mention) target = mention
        }

        try {
            const cardBuffer = await getUserLevelCard(target.id, msgEvent.guildId)
            await msgEvent.reply({
                files: [{
                    attachment: cardBuffer,
                    name: 'card.png'
                }],
                embeds: [{
                    image: { url: "attachment://card.png" },
                    color: 0xaaaaaa,
                    title: `Level card for ${msgEvent.author.username}`
                }]
            })
        } catch (err) {
            error(err)
            await msgEvent.reply("Error generating your stats card.")
        }
    }
}
