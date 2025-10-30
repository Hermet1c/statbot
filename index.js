const startTime = Date.now()

require("dotenv").config({ quiet: true })
const logs = require("./lib/log")
const discord = require("discord.js")
const fs = require("fs")
const client = new discord.Client({ intents: ["GuildMembers", "GuildMessages", "Guilds", "MessageContent", "GuildVoiceStates"] })

client.on("clientReady", () => {
    logs.log(`Logged in as ${client.user.username}!`)

    // load events
    const eventFiles = fs.readdirSync("./events")
    eventFiles.forEach((file) => {
        const eventFile = file.split(".").slice(0, -1).join(".")
        require(`./events/${eventFile}`)
    })
    logs.log(`Loaded ${eventFiles.length} event${eventFiles.length !== 1 ? 's' : ''}!`)

    // load commands
    client.commands = new Map()
    const commandFiles = fs.readdirSync("./commands")
    commandFiles.forEach((file) => {
        const command = require(`./commands/${file.split(".").slice(0, -1).join(".")}`)
        client.commands.set(command.data.name, command)
        command.data.aliases?.forEach((cmdName) => {
            client.commands.set(cmdName, command)
        })
    })
    logs.log(`Loaded ${commandFiles.length} command${commandFiles.length !== 1 ? 's' : ''}!`)

    logs.log("StatBot is ready! Started in", `${Date.now() - startTime} MS`.blue)
})


logs.log("Logging into the bot...")
client.login(process.env.BOT_TOKEN) //login to the bot

module.exports = { client }