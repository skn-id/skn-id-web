CREATE TABLE accounts(
 id TEXT PRIMARY KEY,role TEXT NOT NULL CHECK(role IN('user','dermatologist','admin')),
 profile TEXT NOT NULL, created INTEGER NOT NULL
) STRICT;
CREATE TABLE dermatologists(
 id TEXT PRIMARY KEY REFERENCES accounts ON DELETE RESTRICT,
 credential_state TEXT NOT NULL CHECK(credential_state IN('pending','demo','verified','suspended')),
 public_profile TEXT NOT NULL
) STRICT;
CREATE TABLE sessions(
 digest TEXT PRIMARY KEY,subject TEXT NOT NULL REFERENCES accounts ON DELETE CASCADE,
 expires INTEGER NOT NULL
) STRICT;
CREATE TABLE consents(
 owner TEXT PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,
 version TEXT NOT NULL, granted INTEGER NOT NULL, photos INTEGER NOT NULL CHECK(photos IN(0,1))
) STRICT;
CREATE TABLE catalog(
 id INTEGER PRIMARY KEY,brand TEXT NOT NULL,name TEXT NOT NULL, category TEXT NOT NULL,
 price_inr INTEGER CHECK(price_inr>=0), size TEXT NOT NULL, image TEXT NOT NULL,
 provenance TEXT NOT NULL CHECK(provenance IN('fixture','verified')),verified_at TEXT,
 metadata TEXT NOT NULL CHECK(json_valid(metadata)), CHECK(provenance!='verified' OR verified_at IS NOT NULL)
) STRICT;
CREATE TABLE sources(
 product INTEGER NOT NULL REFERENCES catalog, retailer TEXT NOT NULL,url TEXT NOT NULL,
 verified_at TEXT,availability TEXT NOT NULL,price_inr INTEGER CHECK(price_inr>=0),
 rating REAL CHECK(rating BETWEEN 0 AND 5),rating_count INTEGER,review_count INTEGER, review_url TEXT,
 PRIMARY KEY(product,url)
) STRICT;
CREATE TABLE preferences(owner TEXT PRIMARY KEY REFERENCES accounts ON DELETE CASCADE,data TEXT NOT NULL) STRICT;
CREATE TABLE saved(owner TEXT NOT NULL REFERENCES accounts ON DELETE CASCADE,product INTEGER NOT NULL REFERENCES catalog,PRIMARY KEY(owner,product)) STRICT;
CREATE TABLE drafts(owner TEXT PRIMARY KEY REFERENCES consents ON DELETE CASCADE, data TEXT NOT NULL,updated INTEGER NOT NULL) STRICT;
CREATE TABLE questionnaires(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES consents ON DELETE CASCADE,data TEXT NOT NULL,submitted INTEGER NOT NULL,consent_version TEXT NOT NULL,UNIQUE(id,owner)) STRICT;
CREATE TABLE requests(
 id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES accounts ON DELETE CASCADE, questionnaire TEXT NOT NULL,
 reviewer TEXT REFERENCES dermatologists, status TEXT NOT NULL CHECK(status IN('pending','assigned','information_requested','reviewed')),
 version INTEGER NOT NULL DEFAULT 1,created INTEGER NOT NULL, FOREIGN KEY(questionnaire,owner) REFERENCES questionnaires(id,owner) ON DELETE CASCADE,
 CHECK((status='pending')=(reviewer IS NULL))
) STRICT;
CREATE INDEX queue ON requests(reviewer,status);
CREATE INDEX personal ON requests(owner,created);
CREATE TABLE reports(
 id TEXT PRIMARY KEY, request TEXT NOT NULL REFERENCES requests ON DELETE CASCADE,
 version INTEGER NOT NULL, stage TEXT NOT NULL CHECK(stage IN('preliminary','reviewed')), approved_by TEXT REFERENCES dermatologists,
 data TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE(request,version),
 CHECK((stage='reviewed')=(approved_by IS NOT NULL))
) STRICT;
CREATE TABLE review_history(
 request TEXT NOT NULL REFERENCES requests ON DELETE CASCADE,version INTEGER NOT NULL,
 actor TEXT NOT NULL REFERENCES accounts, action TEXT NOT NULL, detail TEXT NOT NULL,created INTEGER NOT NULL,
 PRIMARY KEY(request,version)
) STRICT;
CREATE TABLE photos(id TEXT PRIMARY KEY, questionnaire TEXT NOT NULL REFERENCES questionnaires ON DELETE CASCADE, data TEXT NOT NULL, expires INTEGER NOT NULL) STRICT;
CREATE TABLE routine_days(owner TEXT NOT NULL REFERENCES consents ON DELETE CASCADE,day TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(owner,day)) STRICT;
CREATE TABLE checkins(owner TEXT NOT NULL REFERENCES consents ON DELETE CASCADE,day TEXT NOT NULL,data TEXT NOT NULL,PRIMARY KEY(owner,day)) STRICT;
CREATE TABLE notifications(id TEXT PRIMARY KEY,owner TEXT NOT NULL REFERENCES accounts ON DELETE CASCADE, request TEXT NOT NULL REFERENCES requests ON DELETE CASCADE, kind TEXT NOT NULL,created INTEGER NOT NULL,seen INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE TABLE audit(seq INTEGER PRIMARY KEY,actor TEXT,action TEXT NOT NULL,object_id TEXT,result TEXT NOT NULL,at INTEGER NOT NULL) STRICT;
PRAGMA user_version=1;
