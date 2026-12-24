CREATE TABLE IF NOT EXISTS sessions (id text PRIMARY KEY NOT NULL, until integer NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (id text PRIMARY KEY NOT NULL, n integer NOT NULL, until integer NOT NULL);
