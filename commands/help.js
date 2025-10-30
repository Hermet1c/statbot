const { client } = require("..")
const db = require("../lib/database")
const discord = require("discord.js")

module.exports = {
    data: {
        name: "help",
        aliases: ["?"],
        description: "Lists all commands or detailed info about a specific one",
        help: `\`${process.env.COMMAND_PREFIX}help\`: Shows all commands\n\`${process.env.COMMAND_PREFIX}help [command]\`: Shows detailed help for a command`
    },

    /**
     * @param {string[]} args 
     * @param {discord.Message} msgEvent 
     */
    execute: async (args, msgEvent) => {
        const commands = [...client.commands.values()]
            .reduce((acc, cmd) => {
                if (!acc.some(c => c.data.name === cmd.data.name)) acc.push(cmd)
                return acc
            }, [])
            .map(c => c.data)

        const query = args[0]?.toLowerCase()
        const embed = new discord.EmbedBuilder().setColor(0x00ff6c)

        if (query) {
            const cmd = commands.find(c =>
                c.name === query || c.aliases?.includes(query)
            )

            if (!cmd)
                return msgEvent.reply(`no command found for \`${query}\``)

            embed
                .setTitle(`📖 Help: ${process.env.COMMAND_PREFIX}${cmd.name}`)
                .setDescription(cmd.description || "no description provided")
                .addFields(
                    { name: "Aliases", value: cmd.aliases?.length ? cmd.aliases.join(", ") : "none", inline: false },
                    { name: "Usage", value: cmd.help || "no usage info available", inline: false }
                )

            return msgEvent.reply({ embeds: [embed] })
        }

        embed
            .setTitle("📚 Command List")
            .setDescription("Here's a list of all available commands:")
            .addFields(
                commands.map(cmd => ({
                    name: `${process.env.COMMAND_PREFIX}${cmd.name}${cmd.aliases?.length ? ` (${cmd.aliases.join(", ")})` : ""}`,
                    value: cmd.description || "no description",
                    inline: false
                }))
            )
            .addFields({
                name: "📖 Help Command Usage",
                value: `\`${process.env.COMMAND_PREFIX}help\`: Shows all commands\n\`${process.env.COMMAND_PREFIX}help [command]\`: Shows detailed help for a specific command`,
                inline: false
            })
            .setFooter({ text: `Total commands: ${commands.length}` })

        await msgEvent.reply({ embeds: [embed] })
    }
}
