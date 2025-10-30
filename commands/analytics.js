const db = require("../lib/database")
const Discord = require("discord.js")
const { ChartJSNodeCanvas } = require("chartjs-node-canvas")

const width = 800
const height = 400
const chartJSNodeCanvas = new ChartJSNodeCanvas({
    width,
    height,
    backgroundColour: "#2c2c2c" // dark gray background
})

function getTimeFilter(arg) {
    const now = Date.now()
    switch (arg) {
        case "week":
            return now - 7 * 24 * 60 * 60 * 1000
        case "day":
            return now - 24 * 60 * 60 * 1000
        case "alltime":
        default:
            return 0
    }
}

function createChart(labels, data, title, barColor) {
    return chartJSNodeCanvas.renderToBuffer({
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    label: title,
                    data,
                    backgroundColor: barColor
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                title: { display: true, text: title, color: "#ffffff", font: { size: 24 } }
            },
            scales: {
                x: { ticks: { color: "#ffffff", font: { size: 16 } } },
                y: { ticks: { color: "#ffffff", font: { size: 16 } }, beginAtZero: true }
            }
        }
    })
}

module.exports = {
    data: {
        name: "analytics",
        aliases: ["serverstats", "stats", "stat", "activity"],
        description: "Get server statistics",
        help: `\`${process.env.COMMAND_PREFIX}analytics leaderboard\`: Shows the top users by level\n\`${process.env.COMMAND_PREFIX}analytics messages [day|week|alltime]\`: Shows message activity\n\`${process.env.COMMAND_PREFIX}analytics voice [day|week|alltime]\`: Shows voice activity duration`
    },

    /**
     * @param {string[]} args 
     * @param {discord.Message} msgEvent 
     */
    execute: async (args, msgEvent) => {
        const type = args.shift() || "leaderboard"
        const periodArg = args.shift() || "alltime"
        const since = getTimeFilter(periodArg)

        const rows = await db.all("SELECT * FROM guildUser WHERE guildId = ?", [msgEvent.guildId])
        if (!rows || rows.length === 0) return msgEvent.reply("No data found.")

        switch (type) {
            case "leaderboard":
                {
                    const sorted = rows.sort((a, b) => b.level - a.level || b.exp - a.exp)
                    const top10 = sorted.slice(0, 10)

                    const embed = new Discord.EmbedBuilder()
                        .setTitle(`Server Level Leaderboard`)
                        .setColor("#00bcd4")
                        .setDescription(top10.map((u, i) => {
                            return `__${i + 1}. ${u.username}__Level: ${u.level}, XP: ${u.exp}`
                        }).join("\n"))

                    await msgEvent.reply({ embeds: [embed] })
                }
                break

            case "messages":
                {
                    const labels = []
                    const data = []

                    rows.forEach(u => {
                        const timestamps = JSON.parse(u.messageTimestamps || "[]")
                        const filtered = timestamps.filter(t => t >= since)
                        labels.push(u.username)
                        data.push(filtered.length)
                    })

                    const buffer = await createChart(labels, data, `Messages (${periodArg})`, "rgba(0, 123, 255, 0.8)")
                    await msgEvent.reply({ files: [{ attachment: buffer, name: "messages.png" }] })
                }
                break

            case "voice":
                {
                    const labels = []
                    const data = []

                    rows.forEach(u => {
                        const voiceMinutes = Math.floor((u.voiceSeconds || 0) / 60)
                        labels.push(u.username)
                        data.push(voiceMinutes)
                    })

                    const buffer = await createChart(labels, data, `Voice Activity`, "rgba(0, 200, 100, 0.8)")
                    await msgEvent.reply({ files: [{ attachment: buffer, name: "voice.png" }] })
                }
                break
            default:
                msgEvent.reply("Unknown stats type. Use `leaderboard`, `messages`, `voice`, or `level`.")
        }
    }
}
