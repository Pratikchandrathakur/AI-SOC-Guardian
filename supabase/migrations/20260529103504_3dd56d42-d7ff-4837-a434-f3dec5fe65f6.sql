
-- =========================================================================
-- ENUMS
-- =========================================================================
CREATE TYPE public.app_role AS ENUM (
  't1_analyst', 't2_analyst', 't3_responder', 'threat_hunter',
  'soc_manager', 'senior_manager', 'admin'
);

CREATE TYPE public.agent_status AS ENUM ('active', 'disconnected', 'never_connected', 'pending');
CREATE TYPE public.alert_status AS ENUM (
  'new', 'triaged', 'investigating', 'contained', 'eradicated',
  'recovered', 'closed_resolved', 'closed_false_positive'
);
CREATE TYPE public.incident_status AS ENUM (
  'new', 'triaged', 'investigating', 'contained', 'eradicated',
  'recovered', 'closed_resolved', 'closed_false_positive'
);
CREATE TYPE public.severity_tier AS ENUM ('info', 'low', 'medium', 'high', 'critical');
CREATE TYPE public.containment_action_type AS ENUM (
  'isolate_agent', 'block_ip_firewall', 'disable_ad_user', 'kill_process',
  'quarantine_file', 'revoke_session', 'open_jira_ticket', 'notify_slack',
  'email_stakeholder'
);
CREATE TYPE public.containment_status AS ENUM ('pending', 'approved', 'executing', 'succeeded', 'failed', 'rolled_back');
CREATE TYPE public.ioc_type AS ENUM ('ip', 'domain', 'hash', 'user', 'url', 'email');

-- =========================================================================
-- PROFILES
-- =========================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  team TEXT,
  shift TEXT,
  theme_preference TEXT DEFAULT 'dark',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_read_all_auth" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- =========================================================================
-- USER ROLES (separate table, never on profile)
-- =========================================================================
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(_user_id UUID, _roles public.app_role[])
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = ANY(_roles))
$$;

CREATE POLICY "user_roles_self_read" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'soc_manager'));
CREATE POLICY "user_roles_admin_all" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Auto-create profile + assign t1_analyst on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 't1_analyst');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================================
-- AGENTS (Wazuh-shape)
-- =========================================================================
CREATE TABLE public.agents (
  id TEXT PRIMARY KEY,                       -- Wazuh agent id e.g. "001"
  name TEXT NOT NULL,
  ip INET,
  os_platform TEXT,
  os_version TEXT,
  agent_version TEXT,
  status public.agent_status NOT NULL DEFAULT 'active',
  agent_group TEXT,
  last_keepalive TIMESTAMPTZ,
  manager_node TEXT,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.agents TO authenticated;
GRANT ALL ON public.agents TO service_role;
ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "agents_read_auth" ON public.agents FOR SELECT TO authenticated USING (true);
CREATE POLICY "agents_admin_write" ON public.agents FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','soc_manager']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','soc_manager']::public.app_role[]));

-- =========================================================================
-- RULES
-- =========================================================================
CREATE TABLE public.rules (
  id INTEGER PRIMARY KEY,                    -- Wazuh rule.id
  level SMALLINT NOT NULL CHECK (level BETWEEN 0 AND 15),
  description TEXT NOT NULL,
  groups TEXT[] NOT NULL DEFAULT '{}',
  mitre_ids TEXT[] NOT NULL DEFAULT '{}',
  mitre_tactics TEXT[] NOT NULL DEFAULT '{}',
  mitre_techniques TEXT[] NOT NULL DEFAULT '{}',
  decoder_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.rules TO authenticated;
GRANT ALL ON public.rules TO service_role;
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rules_read_auth" ON public.rules FOR SELECT TO authenticated USING (true);
CREATE POLICY "rules_hunter_write" ON public.rules FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','soc_manager','threat_hunter']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['admin','soc_manager','threat_hunter']::public.app_role[]));

-- =========================================================================
-- EVENTS (raw Wazuh-shape)
-- =========================================================================
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ts TIMESTAMPTZ NOT NULL DEFAULT now(),
  rule_id INTEGER REFERENCES public.rules(id),
  rule_level SMALLINT,
  rule_description TEXT,
  agent_id TEXT REFERENCES public.agents(id),
  agent_name TEXT,
  agent_ip INET,
  src_ip INET,
  dst_ip INET,
  src_user TEXT,
  dst_user TEXT,
  decoder_name TEXT,
  location TEXT,
  full_log TEXT,
  raw JSONB NOT NULL,
  promoted BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX events_ts_idx ON public.events (ts DESC);
CREATE INDEX events_agent_idx ON public.events (agent_id, ts DESC);
CREATE INDEX events_rule_idx ON public.events (rule_id, ts DESC);
GRANT SELECT ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "events_read_auth" ON public.events FOR SELECT TO authenticated USING (true);

-- =========================================================================
-- ALERTS
-- =========================================================================
CREATE TABLE public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  ts TIMESTAMPTZ NOT NULL DEFAULT now(),
  rule_id INTEGER REFERENCES public.rules(id),
  rule_level SMALLINT,
  severity public.severity_tier NOT NULL DEFAULT 'low',
  status public.alert_status NOT NULL DEFAULT 'new',
  agent_id TEXT REFERENCES public.agents(id),
  agent_name TEXT,
  src_ip INET,
  dst_ip INET,
  title TEXT NOT NULL,
  summary TEXT,
  anomaly_score SMALLINT,
  is_anomaly BOOLEAN DEFAULT false,
  ai_reason TEXT,
  ai_confidence SMALLINT,
  ai_category TEXT,
  mitre_tactic TEXT,
  mitre_technique TEXT,
  kill_chain_phase TEXT,
  attacker_goal TEXT,
  recommended_playbook TEXT,
  assignee_id UUID REFERENCES auth.users(id),
  sla_due_at TIMESTAMPTZ,
  triage_queue BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX alerts_ts_idx ON public.alerts (ts DESC);
CREATE INDEX alerts_status_idx ON public.alerts (status, ts DESC);
CREATE INDEX alerts_severity_idx ON public.alerts (severity, ts DESC);
GRANT SELECT, INSERT, UPDATE ON public.alerts TO authenticated;
GRANT ALL ON public.alerts TO service_role;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alerts_read_auth" ON public.alerts FOR SELECT TO authenticated USING (true);
CREATE POLICY "alerts_t2_update" ON public.alerts FOR UPDATE TO authenticated
  USING (public.has_any_role(auth.uid(),
    ARRAY['t1_analyst','t2_analyst','t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]));

-- =========================================================================
-- INCIDENTS
-- =========================================================================
CREATE TABLE public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  ai_narrative TEXT,
  severity public.severity_tier NOT NULL DEFAULT 'medium',
  status public.incident_status NOT NULL DEFAULT 'new',
  owner_id UUID REFERENCES auth.users(id),
  mitre_tactics TEXT[] NOT NULL DEFAULT '{}',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  contained_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  mttr_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.incidents TO authenticated;
GRANT ALL ON public.incidents TO service_role;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "incidents_read_auth" ON public.incidents FOR SELECT TO authenticated USING (true);
CREATE POLICY "incidents_write_t2plus" ON public.incidents FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(),
    ARRAY['t2_analyst','t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(),
    ARRAY['t2_analyst','t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]));

CREATE TABLE public.incident_alerts (
  incident_id UUID NOT NULL REFERENCES public.incidents(id) ON DELETE CASCADE,
  alert_id UUID NOT NULL REFERENCES public.alerts(id) ON DELETE CASCADE,
  PRIMARY KEY (incident_id, alert_id)
);
GRANT SELECT, INSERT, DELETE ON public.incident_alerts TO authenticated;
GRANT ALL ON public.incident_alerts TO service_role;
ALTER TABLE public.incident_alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "incident_alerts_read" ON public.incident_alerts FOR SELECT TO authenticated USING (true);
CREATE POLICY "incident_alerts_write" ON public.incident_alerts FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(),
    ARRAY['t2_analyst','t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(),
    ARRAY['t2_analyst','t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]));

-- =========================================================================
-- IOCs
-- =========================================================================
CREATE TABLE public.iocs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ioc_type public.ioc_type NOT NULL,
  value TEXT NOT NULL,
  first_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT,
  reputation SMALLINT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (ioc_type, value)
);
GRANT SELECT, INSERT, UPDATE ON public.iocs TO authenticated;
GRANT ALL ON public.iocs TO service_role;
ALTER TABLE public.iocs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "iocs_read" ON public.iocs FOR SELECT TO authenticated USING (true);
CREATE POLICY "iocs_write" ON public.iocs FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(),
    ARRAY['t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(),
    ARRAY['t3_responder','threat_hunter','soc_manager','admin']::public.app_role[]));

-- =========================================================================
-- PLAYBOOKS
-- =========================================================================
CREATE TABLE public.playbooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  trigger_conditions JSONB NOT NULL DEFAULT '{}',
  steps JSONB NOT NULL DEFAULT '[]',
  requires_role public.app_role NOT NULL DEFAULT 't2_analyst',
  requires_approval BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.playbooks TO authenticated;
GRANT ALL ON public.playbooks TO service_role;
ALTER TABLE public.playbooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "playbooks_read" ON public.playbooks FOR SELECT TO authenticated USING (true);
CREATE POLICY "playbooks_manage" ON public.playbooks FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['soc_manager','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['soc_manager','admin']::public.app_role[]));

CREATE TABLE public.playbook_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playbook_id UUID NOT NULL REFERENCES public.playbooks(id),
  incident_id UUID REFERENCES public.incidents(id),
  status TEXT NOT NULL DEFAULT 'running',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  step_log JSONB NOT NULL DEFAULT '[]',
  triggered_by UUID REFERENCES auth.users(id)
);
GRANT SELECT, INSERT, UPDATE ON public.playbook_runs TO authenticated;
GRANT ALL ON public.playbook_runs TO service_role;
ALTER TABLE public.playbook_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "playbook_runs_read" ON public.playbook_runs FOR SELECT TO authenticated USING (true);
CREATE POLICY "playbook_runs_write" ON public.playbook_runs FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(),
    ARRAY['t2_analyst','t3_responder','soc_manager','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(),
    ARRAY['t2_analyst','t3_responder','soc_manager','admin']::public.app_role[]));

-- =========================================================================
-- CONTAINMENT ACTIONS
-- =========================================================================
CREATE TABLE public.containment_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES public.incidents(id),
  alert_id UUID REFERENCES public.alerts(id),
  action_type public.containment_action_type NOT NULL,
  target TEXT NOT NULL,
  status public.containment_status NOT NULL DEFAULT 'pending',
  executed_by UUID REFERENCES auth.users(id),
  executed_at TIMESTAMPTZ,
  result JSONB,
  rollback_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.containment_actions TO authenticated;
GRANT ALL ON public.containment_actions TO service_role;
ALTER TABLE public.containment_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "containment_read" ON public.containment_actions FOR SELECT TO authenticated USING (true);
CREATE POLICY "containment_t3_write" ON public.containment_actions FOR ALL TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['t3_responder','soc_manager','admin']::public.app_role[]))
  WITH CHECK (public.has_any_role(auth.uid(), ARRAY['t3_responder','soc_manager','admin']::public.app_role[]));

-- =========================================================================
-- BASELINES
-- =========================================================================
CREATE TABLE public.baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT REFERENCES public.agents(id),
  rule_id INTEGER REFERENCES public.rules(id),
  window_start TIMESTAMPTZ NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  distinct_src_ips INTEGER NOT NULL DEFAULT 0,
  hour_histogram INTEGER[] NOT NULL DEFAULT ARRAY[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (agent_id, rule_id, window_start)
);
GRANT SELECT ON public.baselines TO authenticated;
GRANT ALL ON public.baselines TO service_role;
ALTER TABLE public.baselines ENABLE ROW LEVEL SECURITY;
CREATE POLICY "baselines_read" ON public.baselines FOR SELECT TO authenticated USING (true);

-- =========================================================================
-- COMMENTS
-- =========================================================================
CREATE TABLE public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID REFERENCES public.incidents(id) ON DELETE CASCADE,
  alert_id UUID REFERENCES public.alerts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES auth.users(id),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.comments TO authenticated;
GRANT ALL ON public.comments TO service_role;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comments_read" ON public.comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "comments_insert_self" ON public.comments FOR INSERT TO authenticated WITH CHECK (author_id = auth.uid());

-- =========================================================================
-- AUDIT LOG
-- =========================================================================
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_state JSONB,
  after_state JSONB,
  ip INET,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_read_manager" ON public.audit_log FOR SELECT TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['soc_manager','senior_manager','admin']::public.app_role[]));

-- =========================================================================
-- NOTIFICATIONS
-- =========================================================================
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif_own_read" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "notif_own_update" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- =========================================================================
-- AI FEEDBACK
-- =========================================================================
CREATE TABLE public.ai_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES public.alerts(id) ON DELETE CASCADE,
  analyst_id UUID NOT NULL REFERENCES auth.users(id),
  was_correct BOOLEAN NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.ai_feedback TO authenticated;
GRANT ALL ON public.ai_feedback TO service_role;
ALTER TABLE public.ai_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ai_feedback_read" ON public.ai_feedback FOR SELECT TO authenticated USING (true);
CREATE POLICY "ai_feedback_insert" ON public.ai_feedback FOR INSERT TO authenticated WITH CHECK (analyst_id = auth.uid());

-- =========================================================================
-- SIMULATOR SETTINGS (singleton row)
-- =========================================================================
CREATE TABLE public.simulator_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT true,
  rate_per_minute INTEGER NOT NULL DEFAULT 12,
  scenarios JSONB NOT NULL DEFAULT '["ssh_bruteforce","web_sqli_rce","phishing_exfil","ransomware","insider","lolbins"]',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.simulator_settings (id) VALUES (1) ON CONFLICT DO NOTHING;
GRANT SELECT ON public.simulator_settings TO authenticated;
GRANT ALL ON public.simulator_settings TO service_role;
ALTER TABLE public.simulator_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sim_read" ON public.simulator_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "sim_admin_write" ON public.simulator_settings FOR UPDATE TO authenticated
  USING (public.has_any_role(auth.uid(), ARRAY['admin','soc_manager']::public.app_role[]));

-- =========================================================================
-- REALTIME
-- =========================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.alerts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.containment_actions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;

-- =========================================================================
-- SEED DATA
-- =========================================================================
INSERT INTO public.agents (id, name, ip, os_platform, os_version, agent_version, status, agent_group, last_keepalive, manager_node) VALUES
('001','web-dmz-01','10.0.10.11','ubuntu','22.04','v4.7.2','active','web-dmz',now()-interval '12 seconds','manager-01'),
('002','web-dmz-02','10.0.10.12','ubuntu','22.04','v4.7.2','active','web-dmz',now()-interval '8 seconds','manager-01'),
('003','web-dmz-03','10.0.10.13','rhel','9.3','v4.7.2','active','web-dmz',now()-interval '4 seconds','manager-01'),
('004','corp-laptop-014','10.0.20.14','windows','10.0.19045','v4.7.1','active','corp-endpoints',now()-interval '23 seconds','manager-01'),
('005','corp-laptop-027','10.0.20.27','windows','10.0.19045','v4.7.1','active','corp-endpoints',now()-interval '60 seconds','manager-01'),
('006','corp-laptop-103','10.0.20.103','macos','14.3','v4.7.1','active','corp-endpoints',now()-interval '3 seconds','manager-01'),
('007','corp-laptop-198','10.0.20.198','windows','10.0.19045','v4.7.1','disconnected','corp-endpoints',now()-interval '2 hours','manager-01'),
('008','finance-db-01','10.0.30.11','rhel','9.3','v4.7.2','active','finance-db',now()-interval '6 seconds','manager-02'),
('009','finance-db-02','10.0.30.12','rhel','9.3','v4.7.2','active','finance-db',now()-interval '5 seconds','manager-02'),
('010','finance-app-01','10.0.30.21','ubuntu','22.04','v4.7.2','active','finance-db',now()-interval '11 seconds','manager-02'),
('011','dc-primary','10.0.40.5','windows','10.0.20348','v4.7.2','active','infra',now()-interval '7 seconds','manager-01'),
('012','jump-host-01','10.0.40.10','ubuntu','22.04','v4.7.2','active','infra',now()-interval '9 seconds','manager-02');

INSERT INTO public.rules (id, level, description, groups, mitre_ids, mitre_tactics, mitre_techniques, decoder_name) VALUES
(5710, 5, 'sshd: Attempt to login using a non-existent user', ARRAY['authentication_failed','sshd'], ARRAY['T1110.001'], ARRAY['Credential Access'], ARRAY['Brute Force: Password Guessing'], 'sshd'),
(5712, 10, 'sshd: brute force trying to get access to the system. Authentication failed.', ARRAY['authentication_failures','sshd','attack'], ARRAY['T1110.001'], ARRAY['Credential Access'], ARRAY['Brute Force: Password Guessing'], 'sshd'),
(5715, 3, 'sshd: authentication success', ARRAY['authentication_success','sshd'], ARRAY[]::TEXT[], ARRAY[]::TEXT[], ARRAY[]::TEXT[], 'sshd'),
(5402, 12, 'Successful sudo to ROOT executed', ARRAY['authentication_success','syslog','sudo'], ARRAY['T1548.003'], ARRAY['Privilege Escalation'], ARRAY['Sudo and Sudo Caching'], 'sudo'),
(31100, 6, 'Web server 400 error code', ARRAY['web','accesslog'], ARRAY[]::TEXT[], ARRAY[]::TEXT[], ARRAY[]::TEXT[], 'web-accesslog'),
(31103, 10, 'SQL injection attempt detected', ARRAY['web','attack','sql_injection'], ARRAY['T1190'], ARRAY['Initial Access'], ARRAY['Exploit Public-Facing Application'], 'web-accesslog'),
(31151, 12, 'Multiple web server 500 errors from same source', ARRAY['web','attack'], ARRAY['T1190'], ARRAY['Initial Access'], ARRAY['Exploit Public-Facing Application'], 'web-accesslog'),
(87105, 11, 'osquery: anomalous process execution detected', ARRAY['osquery','process_anomaly'], ARRAY['T1059'], ARRAY['Execution'], ARRAY['Command and Scripting Interpreter'], 'osquery'),
(100002, 13, 'Custom AI-flagged anomaly: behavior deviates from baseline', ARRAY['anomaly','ai_detected'], ARRAY[]::TEXT[], ARRAY[]::TEXT[], ARRAY[]::TEXT[], 'sentinel-ai'),
(100020, 14, 'Reverse shell pattern detected in process command line', ARRAY['attack','process'], ARRAY['T1059.004'], ARRAY['Execution'], ARRAY['Unix Shell'], 'osquery'),
(60106, 12, 'PowerShell encoded command executed', ARRAY['windows','powershell','attack'], ARRAY['T1059.001','T1027'], ARRAY['Execution','Defense Evasion'], ARRAY['PowerShell','Obfuscated Files or Information'], 'windows_eventchannel'),
(80710, 13, 'Mass file modification consistent with ransomware', ARRAY['ransomware','file_integrity'], ARRAY['T1486'], ARRAY['Impact'], ARRAY['Data Encrypted for Impact'], 'fim'),
(91531, 9, 'Impossible travel: same user authenticated from distant locations within short window', ARRAY['authentication','geoip'], ARRAY['T1078'], ARRAY['Initial Access'], ARRAY['Valid Accounts'], 'cloud-auth'),
(92010, 11, 'Anomalous SMB lateral movement', ARRAY['lateral_movement','windows'], ARRAY['T1021.002'], ARRAY['Lateral Movement'], ARRAY['SMB/Windows Admin Shares'], 'windows_eventchannel'),
(95001, 10, 'Off-hours large data download by user', ARRAY['data_exfiltration','insider'], ARRAY['T1020'], ARRAY['Exfiltration'], ARRAY['Automated Exfiltration'], 'cloud-storage');

INSERT INTO public.iocs (ioc_type, value, source, reputation, notes) VALUES
('ip','45.137.21.18','AbuseIPDB',92,'SSH brute-force botnet'),
('ip','185.220.101.45','TOR exit node list',78,'Known TOR exit'),
('ip','193.32.162.157','MISP',88,'Phishing C2'),
('domain','login-secure-update.com','OpenPhish',95,'Credential phishing'),
('domain','cdn-update-microsoft.xyz','MISP',90,'Fake MS update C2'),
('hash','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855','VirusTotal',85,'Ransomware loader'),
('user','svc-backup-stale','internal',60,'Stale service account flagged'),
('url','http://193.32.162.157/upload','MISP',92,'Exfil endpoint');

INSERT INTO public.playbooks (name, description, requires_role, requires_approval, steps) VALUES
('Isolate compromised host','Isolate the affected agent at the network layer and notify the on-call responder.','t3_responder',false,
  '[{"type":"isolate_agent","target":"$incident.primary_agent"},{"type":"notify_slack","target":"#soc-incidents"},{"type":"open_jira_ticket","target":"SOC"}]'::jsonb),
('Block source IP','Push a firewall rule to block the offending source IP.','t3_responder',true,
  '[{"type":"block_ip_firewall","target":"$alert.src_ip"},{"type":"add_ioc","target":"$alert.src_ip"}]'::jsonb),
('Disable user + revoke sessions','Disable AD account and revoke all active sessions.','t3_responder',true,
  '[{"type":"disable_ad_user","target":"$alert.dst_user"},{"type":"revoke_session","target":"$alert.dst_user"}]'::jsonb),
('Ransomware containment','Isolate host, kill suspicious process, quarantine files.','soc_manager',true,
  '[{"type":"isolate_agent","target":"$incident.primary_agent"},{"type":"kill_process","target":"$alert.process"},{"type":"quarantine_file","target":"$alert.file"}]'::jsonb),
('Phishing response','Notify user, quarantine email, block sender.','t3_responder',false,
  '[{"type":"email_stakeholder","target":"$alert.dst_user"},{"type":"block_ip_firewall","target":"$alert.src_ip"}]'::jsonb),
('Notify on-call only','Page on-call without taking automated action.','t2_analyst',false,
  '[{"type":"notify_slack","target":"#soc-oncall"}]'::jsonb);
