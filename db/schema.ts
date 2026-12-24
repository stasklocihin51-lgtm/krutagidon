import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('rooms',{code:text('code').primaryKey(),rev:integer('rev').notNull(),body:text('body').notNull(),updated:integer('updated').notNull()});
