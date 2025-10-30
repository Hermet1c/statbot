require("colors")
const fs = require("fs")

const logs = []

function log(...text) {
    const timestamp = getTimestamp()
    const message = `${timestamp}`.gray + ` | ` + text.join(" ")
    console.log(message)
    logs.push(message)
}

function warn(...text) {
    const timestamp = getTimestamp()
    const message = `${timestamp}`.gray + ` | ` + `WARNING `.yellow + text.join(" ")
    console.log(message)
    logs.push(message)
}

function error(errorStack) {
    const timestamp = getTimestamp()
    console.log(`${timestamp}`.gray + ` | `, `ERROR`.red, errorStack.message)
    saveLogs(errorStack)
}

function getTimestamp(date = new Date()) {
    const dd = String(date.getDate()).padStart(2, '0')
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const yy = String(date.getFullYear()).slice(-2)
    let hours = date.getHours()
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    const ampm = hours >= 12 ? 'PM' : 'AM'
    hours = hours % 12 || 12
    return `${dd}/${mm}/${yy} ${hours}${ampm} ${minutes}:${seconds}`
}

function saveLogs(errorStack = null) {
    const ts = getTimestamp()
    const [date, time] = ts.split(" ")

    const basePath = `./logs/${date.split("/").reverse().join("/")}`
    const path = errorStack
        ? `${basePath}/errors/${time.replace(/:/g, '-')}.txt`
        : `${basePath}/${time.replace(/:/g, '-')}.txt`

    const dir = path.substring(0, path.lastIndexOf('/'))
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
    }

    if (errorStack) {
        const content = `${getTimestamp()} | ERROR | ${errorStack.stack || errorStack.message || String(errorStack)}\n`
        fs.appendFileSync(path, content)
    } else {
        if (logs.length) {
            fs.appendFileSync(path, logs.map((i) => i.replace(/\[\d+m/g, '')).join('\n') + '\n')
            logs.length = 0
        }
    }
}

setInterval(saveLogs, 30 * 1000);

module.exports = { log, warn, error }
