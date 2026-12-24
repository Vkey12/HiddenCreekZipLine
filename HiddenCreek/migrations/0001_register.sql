CREATE TABLE IF NOT EXISTS `registrations` (
	`ref` text PRIMARY KEY NOT NULL,
	`requestId` text NOT NULL,
	`created` text NOT NULL,
	`day` text NOT NULL,
	`rider` text NOT NULL,
	`phone` text NOT NULL,
	`age` text NOT NULL,
	`guardian` text NOT NULL,
	`emergency` text NOT NULL,
	`contact` text NOT NULL,
	`ticket` text NOT NULL,
	`lang` text NOT NULL,
	`terms` text NOT NULL,
	`version` text NOT NULL,
	`media` integer NOT NULL,
	`status` text NOT NULL,
	`log` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `registrations_requestId_unique` ON `registrations` (`requestId`);
CREATE INDEX IF NOT EXISTS by_day ON registrations(day,created);
