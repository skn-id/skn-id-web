CREATE TABLE opinions(
 request TEXT PRIMARY KEY REFERENCES requests ON DELETE CASCADE,
 original TEXT NOT NULL REFERENCES requests ON DELETE CASCADE,
 ordinal INTEGER NOT NULL CHECK(ordinal>=2),
 reviewer TEXT NOT NULL REFERENCES dermatologists,
 consent_at INTEGER NOT NULL, fee_inr INTEGER NOT NULL CHECK(fee_inr>=0),
 context TEXT NOT NULL,
 UNIQUE(original,ordinal), UNIQUE(original,reviewer),
 CHECK(original<>request AND ((ordinal=2 AND fee_inr=0) OR (ordinal>2 AND fee_inr>0)))
) STRICT;
CREATE TRIGGER remove_opinions BEFORE DELETE ON requests
BEGIN
 DELETE FROM requests WHERE id IN(SELECT request FROM opinions WHERE original=OLD.id);
END;
CREATE TABLE clarifications(
 id TEXT PRIMARY KEY, request TEXT NOT NULL REFERENCES requests ON DELETE CASCADE,
 question TEXT NOT NULL, created INTEGER NOT NULL, reply TEXT, answered INTEGER
) STRICT;
CREATE UNIQUE INDEX open_clarification ON clarifications(request) WHERE answered IS NULL;
PRAGMA user_version=2;
