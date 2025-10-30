const { client } = require("../index")
const db = require("../lib/database")
const discord = require("discord.js")

client.on("guildMemberAdd", updateMemberStats)
client.on("guildMemberRemove", updateMemberStats)

/**
 * @param {discord.GuildMember} guildMember 
 */
async function updateMemberStats(guildMember) {
    const guild = guildMember.guild
    const guildId = guild.id
    const dbGuild = db.get("SELECT * FROM guild WHERE guildId = ?", [guildId])
    if (!dbGuild) {
        const guildName = guild.name
        db.run("INSERT INTO guild (guildId, guildName, statChannels, notificationChannel) VALUES (?, ?, ?, ?)", [guildId, guildName, "{}", "", ""])
        return
    }

    const editChannelName = async (channelId, textTemplate, value) => {
        const channelText = textTemplate.replace(":value:", value)
        const channel = await guild.channels.fetch(channelId).catch(() => null)
        if (channel) channel.setName(channelText).catch(() => null)
    }

    const statChannels = JSON.parse(dbGuild.statChannels)

    //get all members
    const allMembers = await guild.members.fetch()

    const totalMemberCount = allMembers.size
    if (statChannels.totalMemberCount)
        editChannelName(statChannels.totalMemberCount.channelId, statChannels.totalMemberCount.textTemplate, totalMemberCount)

    if (guildMember.user.bot) {
        const botCount = allMembers.filter(m => m.user.bot).size
        if (statChannels.botCount)
            editChannelName(statChannels.botCount.channelId, statChannels.botCount.textTemplate, botCount)
    } else {
        const memberCount = allMembers.filter(m => !m.user.bot).size
        if (statChannels.memberCount)
            editChannelName(statChannels.memberCount.channelId, statChannels.memberCount.textTemplate, memberCount)
    }
}
