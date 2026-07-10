/**
 * 数据库入口 — 使用 JSON 文件数据库（零依赖，零编译）
 */
import * as json from './db-json';

export const query = json.query;
export const queryOne = json.queryOne;
export const execute = json.execute;
export const insertReturning = json.insertReturning;
export const queryAll = json.queryAll;
export const initDatabase = json.initDatabase;
export const seedDatabase = json.seedDatabase;
