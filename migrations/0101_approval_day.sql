-- The clinic's own day of each signature, approval and pull, saved when it happens. A later change of time zone must not move it.
alter table signature add column signed_on text;
alter table signature add column withdrawn_on text;
alter table edition add column approved_on text;
alter table phrase add column approved_on text;
-- Until now every page and every printed sheet showed the UTC day, so older ones keep it.
update signature set signed_on = substr(created_at, 1, 10), withdrawn_on = substr(withdrawn_at, 1, 10);
update edition set approved_on = substr(created_at, 1, 10);
update phrase set approved_on = substr(created_at, 1, 10);
