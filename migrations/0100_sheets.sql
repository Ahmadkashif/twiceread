create table clinic (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  phone text not null default '',
  same_person integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id)
);
-- Who may sign, set by an owner. "languages" is a JSON list of codes.
create table reader (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  user_id text not null,
  -- Only used for the made-up people of a sample workspace.
  name text not null default '',
  languages text not null default '[]',
  clinician integer not null default 0,
  credential text not null default '',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, user_id)
);
create table sheet (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  title text not null,
  lines text not null,
  archived_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index sheet_workspace on sheet (workspace_id, created_at);
-- One row for each language of a sheet, English included.
create table version (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  sheet_id text not null references sheet(id) on delete cascade,
  lang text not null,
  lines text not null default '{}',
  machine integer not null default 0,
  spoken_only integer not null default 0,
  ticks text not null default '{}',
  reasons text not null default '{}',
  audio text,
  audio_of text,
  audio_note text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (sheet_id, lang)
);
create index version_workspace on version (workspace_id, sheet_id);
-- A name under one exact content. It counts only while "print" is still the print of the content.
create table signature (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  version_id text not null references version(id) on delete cascade,
  role text not null check (role in ('translator', 'clinician')),
  user_id text not null,
  name text not null,
  credential text not null,
  print text not null,
  both_roles integer not null default 0,
  withdrawn_at text,
  withdrawn_by text,
  withdrawn_why text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index signature_version on signature (version_id, created_at);
-- Every content that was ever approved, as it was.
create table edition (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  sheet_id text not null references sheet(id) on delete cascade,
  version_id text not null references version(id) on delete cascade,
  lang text not null,
  no integer not null,
  print text not null,
  content text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index edition_version on edition (version_id, no);
-- The clinic's own approved sentences.
create table phrase (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  lang text not null,
  english text not null,
  other text not null,
  version_id text not null,
  sheet_title text not null,
  approved_by text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, lang, english)
);
