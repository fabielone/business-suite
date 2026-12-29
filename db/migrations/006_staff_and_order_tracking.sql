-- An owner links an account to one staff record in the same workspace. Never infer
-- authority from a mutable contact email. Existing accounts start unlinked.
ALTER TABLE suite_space_members ADD COLUMN member_id text,
  ADD CONSTRAINT staff_in_space FOREIGN KEY(space_id,member_id) REFERENCES suite_contacts(space_id,id),
  ADD CONSTRAINT staff_one_account UNIQUE(space_id,member_id);

-- One current read-only capability per order. Rotation invalidates the previous URL.
CREATE TABLE suite_order_shares (
  space_id uuid NOT NULL,
  order_id text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  created_by uuid NOT NULL,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY(space_id,order_id),
  FOREIGN KEY(space_id,order_id) REFERENCES suite_projects(space_id,id),
  FOREIGN KEY(space_id,created_by) REFERENCES suite_space_members(space_id,user_id)
);
ALTER TABLE suite_order_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE suite_order_shares FORCE ROW LEVEL SECURITY;
CREATE POLICY suite_share_context ON suite_order_shares
USING (space_id::text = nullif(current_setting('suite.space_id',true),''))
WITH CHECK (space_id::text = nullif(current_setting('suite.space_id',true),''));
REVOKE ALL ON suite_order_shares FROM PUBLIC;
