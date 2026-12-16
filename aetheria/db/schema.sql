-- Private server-side schema; do not expose it through the Supabase Data API.
CREATE SCHEMA IF NOT EXISTS aetheria;
CREATE TABLE IF NOT EXISTS aetheria.accounts (
  id UUID PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  character JSONB NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0,
  session_hash TEXT UNIQUE,
  session_expires TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- One private inventory per account; deleted together with its owner.
CREATE TABLE IF NOT EXISTS aetheria.account_inventory (
  account_id UUID PRIMARY KEY REFERENCES aetheria.accounts(id) ON DELETE CASCADE,
  items JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO aetheria.account_inventory (account_id, items)
SELECT id, jsonb_build_object('weapons', character->'weapons', 'weapon', character->'weapon',
  'pets', character->'pets', 'pet', character->'pet', 'potions', character->'potions',
  'mpPotions', character->'mpPotions', 'armor', character->'armor',
  'horse', character->'horse', 'mounted', character->'mounted',
  'companion', character->'companion', 'healer', character->'healer')
FROM aetheria.accounts ON CONFLICT (account_id) DO NOTHING;

-- Preserve the existing runtime roles' DML access for the new private table.
DO $$
DECLARE permission RECORD;
BEGIN
  FOR permission IN
    SELECT DISTINCT grantee, privilege_type FROM information_schema.role_table_grants
    WHERE table_schema = 'aetheria' AND table_name = 'accounts'
      AND privilege_type IN ('SELECT', 'INSERT', 'UPDATE', 'DELETE')
      AND grantee <> current_user AND grantee <> 'PUBLIC'
  LOOP
    EXECUTE format('GRANT %s ON aetheria.account_inventory TO %I',
      permission.privilege_type, permission.grantee);
  END LOOP;
END $$;
