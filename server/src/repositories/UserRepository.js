export class UserRepository {
  constructor(database) {
    this.insertStatement = database.prepare(
      `INSERT INTO users (id, name, email, passwordHash, timeZone, calendarToken, createdAt)
       VALUES (:id, :name, :email, :passwordHash, :timeZone, :calendarToken, :createdAt)`,
    );
    this.findByEmailStatement = database.prepare("SELECT * FROM users WHERE email = ?");
    this.findByIdStatement = database.prepare("SELECT * FROM users WHERE id = ?");
    this.findByCalendarTokenStatement = database.prepare("SELECT * FROM users WHERE calendarToken = ?");
    this.updatePasswordStatement = database.prepare("UPDATE users SET passwordHash = ? WHERE id = ?");
    this.updateTimeZoneStatement = database.prepare("UPDATE users SET timeZone = ? WHERE id = ?");
    this.updateCalendarTokenStatement = database.prepare("UPDATE users SET calendarToken = ? WHERE id = ?");
    this.deleteStatement = database.prepare("DELETE FROM users WHERE id = ?");
  }

  create(user) { this.insertStatement.run(user); }
  findByEmail(email) { return this.findByEmailStatement.get(email) ?? null; }
  findById(id) { return this.findByIdStatement.get(id) ?? null; }
  findByCalendarToken(token) { return this.findByCalendarTokenStatement.get(token) ?? null; }
  updatePassword(id, passwordHash) { this.updatePasswordStatement.run(passwordHash, id); }
  updateTimeZone(id, timeZone) { this.updateTimeZoneStatement.run(timeZone, id); }
  updateCalendarToken(id, token) { this.updateCalendarTokenStatement.run(token, id); }
  delete(id) { this.deleteStatement.run(id); }
}
