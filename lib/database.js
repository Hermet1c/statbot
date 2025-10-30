const sql = require("better-sqlite3")

class Database {
    constructor(dbPath) {
        this.db = sql(dbPath)
    }

    run(query, params = []) {
        return this.db.prepare(query).run(params)
    }

    get(query, params = []) {
        return this.db.prepare(query).get(params)
    }

    all(query, params = []) {
        return this.db.prepare(query).all(params)
    }

    exec(query) {
        return this.db.exec(query)
    }

    close() {
        this.db.close()
    }
}

const db = new Database(process.env.DB_FILE)

db.exec(`
CREATE TABLE IF NOT EXISTS guildUser (
    userId TEXT NOT NULL,
    guildId TEXT NOT NULL,
    username TEXT,
    level INTEGER DEFAULT 0,
    exp INTEGER DEFAULT 0,
    voiceSeconds INTEGER DEFAULT 0,
    messageTimestamps TEXT,
    lastActiveTextChannel TEXT,
    PRIMARY KEY (userId, guildId)
);
`)

db.exec(`
CREATE TABLE IF NOT EXISTS guild (
    guildId TEXT PRIMARY KEY,
    guildName TEXT,
    statChannels TEXT,
    notificationChannel TEXT
);
`)

module.exports = db

