/** 增量迁移：不改写旧钱包、库存或社区记录。 */
export const LIFE_SCHEMA = `
CREATE TABLE garden_plots (id INTEGER PRIMARY KEY, crop TEXT, planted_at INTEGER NOT NULL DEFAULT 0, ready_at INTEGER NOT NULL DEFAULT 0, watered INTEGER NOT NULL DEFAULT 0);
INSERT INTO garden_plots(id) VALUES (1),(2),(3),(4);
CREATE TABLE life_materials (id TEXT PRIMARY KEY, quantity INTEGER NOT NULL CHECK(quantity >= 0));
CREATE TABLE life_harvests (id INTEGER PRIMARY KEY, crop TEXT NOT NULL, date TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE fishing_runs (id INTEGER PRIMARY KEY, fish TEXT NOT NULL, date TEXT NOT NULL, ready_at INTEGER NOT NULL, claimed INTEGER NOT NULL DEFAULT 0, claimed_date TEXT);
CREATE UNIQUE INDEX one_pending_fishing ON fishing_runs(claimed) WHERE claimed = 0;
CREATE TABLE fish_collection (id TEXT PRIMARY KEY, quantity INTEGER NOT NULL);
CREATE TABLE life_quest_claims (date TEXT NOT NULL, quest TEXT NOT NULL, PRIMARY KEY(date, quest));
CREATE TABLE habits (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL);
CREATE TABLE habit_days (habit_id INTEGER NOT NULL, date TEXT NOT NULL, PRIMARY KEY(habit_id, date));
`;
