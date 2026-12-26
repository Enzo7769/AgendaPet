export class SessionRepository {
  constructor(database) {
    this.insertStatement = database.prepare("INSERT INTO sessions (tokenHash, userId, expiresAt) VALUES (?, ?, ?)");
    this.findStatement = database.prepare("SELECT * FROM sessions WHERE tokenHash = ? AND expiresAt > ?");
    this.deleteStatement = database.prepare("DELETE FROM sessions WHERE tokenHash = ?");
    this.deleteByUserStatement = database.prepare("DELETE FROM sessions WHERE userId = ?");
    this.deleteExpiredStatement = database.prepare("DELETE FROM sessions WHERE expiresAt <= ?");
  }

  create(tokenHash, userId, expiresAt) { this.insertStatement.run(tokenHash, userId, expiresAt); }
  findActive(tokenHash) { return this.findStatement.get(tokenHash, new Date().toISOString()) ?? null; }
  delete(tokenHash) { this.deleteStatement.run(tokenHash); }
  deleteByUser(userId) { this.deleteByUserStatement.run(userId); }
  deleteExpired() { this.deleteExpiredStatement.run(new Date().toISOString()); }
}
