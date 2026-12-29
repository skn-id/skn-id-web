-- Keep historical fees and encrypted context exactly as recorded.
DROP TRIGGER remove_opinions;
CREATE TABLE opinions_v4(
 request TEXT PRIMARY KEY REFERENCES requests ON DELETE CASCADE,
 original TEXT NOT NULL REFERENCES requests ON DELETE CASCADE,
 ordinal INTEGER NOT NULL CHECK(ordinal>=2),
 reviewer TEXT NOT NULL REFERENCES dermatologists,
 consent_at INTEGER NOT NULL, fee_inr INTEGER NOT NULL CHECK(fee_inr>=0),
 context TEXT NOT NULL,
 UNIQUE(original,ordinal), UNIQUE(original,reviewer),
 CHECK(original<>request)
) STRICT;
INSERT INTO opinions_v4(request,original,ordinal,reviewer,consent_at,fee_inr,context)
 SELECT request,original,ordinal,reviewer,consent_at,fee_inr,context FROM opinions;
DROP TABLE opinions;
ALTER TABLE opinions_v4 RENAME TO opinions;
CREATE TRIGGER require_opinion_fee BEFORE INSERT ON opinions WHEN NEW.fee_inr<=0
BEGIN
 SELECT RAISE(ABORT,'Additional opinions require a positive fee');
END;
CREATE TRIGGER remove_opinions BEFORE DELETE ON requests
BEGIN
 DELETE FROM requests WHERE id IN(SELECT request FROM opinions WHERE original=OLD.id);
END;
PRAGMA user_version=4;
