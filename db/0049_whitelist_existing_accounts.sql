-- The whitelist now also controls the access of existing accounts (sign-in and session refresh), no longer only the
-- creation of an account: every account that can sign in today stays authorized. Anonymized accounts are left out.
INSERT INTO "whitelist" ("email")
SELECT DISTINCT lower(trim("email")) FROM "user" WHERE "email" NOT LIKE '%@compte-supprime.invalid'
ON CONFLICT ("email") DO NOTHING;
