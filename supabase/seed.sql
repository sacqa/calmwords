-- Live reference data only: roles, plans, prices, specialties, settings.
-- No people, credentials or clinical data are seeded.
insert into roles (name) values
 ('super_admin'),('operations_admin'),('clinical_supervisor'),('counselor'),
 ('content_editor'),('customer_support'),('customer')
on conflict (name) do nothing;
insert into plans (id,name,days,reply_rhythm,features) values
 ('starter','Starter',7,'Replies on working days',array['7 days of private messaging']),
 ('standard','Standard',30,'Thoughtful replies each working day',array['A month of private messaging']),
 ('premium','Premium',30,'Priority reply window',array['Everything in Standard'])
on conflict (id) do nothing;
insert into regional_prices (plan_id,region,currency,amount_cents) values
 ('starter','us','USD',3900),('standard','us','USD',12900),('premium','us','USD',19900),
 ('starter','uk','GBP',2900),('standard','uk','GBP',9900),('premium','uk','GBP',15900)
on conflict (plan_id,region) do nothing;
insert into specialties (name) values
 ('Anxiety'),('Stress'),('Relationship difficulties'),('Workplace stress'),('Loneliness'),
 ('Low self-esteem'),('Grief and loss'),('Life transitions'),('Burnout'),('Social anxiety')
on conflict (name) do nothing;
insert into site_settings (key,value) values
 ('live_text_sessions','false'::jsonb),('matching_open','false'::jsonb)
on conflict (key) do nothing;
