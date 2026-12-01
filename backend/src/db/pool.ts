import mysql from 'mysql2/promise';

export type Db = mysql.Pool;

export function createDbPool(input: { url: string }): Db {
  return mysql.createPool({ uri: input.url, connectionLimit: 10, timezone: 'Z' });
}
