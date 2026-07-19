export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      agents: {
        Row: {
          agent_group: string | null;
          agent_version: string | null;
          id: string;
          ip: unknown;
          last_keepalive: string | null;
          manager_node: string | null;
          name: string;
          os_platform: string | null;
          os_version: string | null;
          registered_at: string;
          status: Database["public"]["Enums"]["agent_status"];
        };
        Insert: {
          agent_group?: string | null;
          agent_version?: string | null;
          id: string;
          ip?: unknown;
          last_keepalive?: string | null;
          manager_node?: string | null;
          name: string;
          os_platform?: string | null;
          os_version?: string | null;
          registered_at?: string;
          status?: Database["public"]["Enums"]["agent_status"];
        };
        Update: {
          agent_group?: string | null;
          agent_version?: string | null;
          id?: string;
          ip?: unknown;
          last_keepalive?: string | null;
          manager_node?: string | null;
          name?: string;
          os_platform?: string | null;
          os_version?: string | null;
          registered_at?: string;
          status?: Database["public"]["Enums"]["agent_status"];
        };
        Relationships: [];
      };
      ai_feedback: {
        Row: {
          alert_id: string | null;
          analyst_id: string;
          created_at: string;
          id: string;
          notes: string | null;
          was_correct: boolean;
        };
        Insert: {
          alert_id?: string | null;
          analyst_id: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          was_correct: boolean;
        };
        Update: {
          alert_id?: string | null;
          analyst_id?: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          was_correct?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "ai_feedback_alert_id_fkey";
            columns: ["alert_id"];
            isOneToOne: false;
            referencedRelation: "alerts";
            referencedColumns: ["id"];
          },
        ];
      };
      alerts: {
        Row: {
          agent_id: string | null;
          agent_name: string | null;
          ai_category: string | null;
          ai_confidence: number | null;
          ai_reason: string | null;
          anomaly_score: number | null;
          assignee_id: string | null;
          attacker_goal: string | null;
          created_at: string;
          dst_ip: unknown;
          event_id: string | null;
          id: string;
          is_anomaly: boolean | null;
          kill_chain_phase: string | null;
          mitre_tactic: string | null;
          mitre_technique: string | null;
          recommended_playbook: string | null;
          rule_id: number | null;
          rule_level: number | null;
          severity: Database["public"]["Enums"]["severity_tier"];
          sla_due_at: string | null;
          src_ip: unknown;
          status: Database["public"]["Enums"]["alert_status"];
          summary: string | null;
          title: string;
          triage_queue: boolean;
          ts: string;
          updated_at: string;
        };
        Insert: {
          agent_id?: string | null;
          agent_name?: string | null;
          ai_category?: string | null;
          ai_confidence?: number | null;
          ai_reason?: string | null;
          anomaly_score?: number | null;
          assignee_id?: string | null;
          attacker_goal?: string | null;
          created_at?: string;
          dst_ip?: unknown;
          event_id?: string | null;
          id?: string;
          is_anomaly?: boolean | null;
          kill_chain_phase?: string | null;
          mitre_tactic?: string | null;
          mitre_technique?: string | null;
          recommended_playbook?: string | null;
          rule_id?: number | null;
          rule_level?: number | null;
          severity?: Database["public"]["Enums"]["severity_tier"];
          sla_due_at?: string | null;
          src_ip?: unknown;
          status?: Database["public"]["Enums"]["alert_status"];
          summary?: string | null;
          title: string;
          triage_queue?: boolean;
          ts?: string;
          updated_at?: string;
        };
        Update: {
          agent_id?: string | null;
          agent_name?: string | null;
          ai_category?: string | null;
          ai_confidence?: number | null;
          ai_reason?: string | null;
          anomaly_score?: number | null;
          assignee_id?: string | null;
          attacker_goal?: string | null;
          created_at?: string;
          dst_ip?: unknown;
          event_id?: string | null;
          id?: string;
          is_anomaly?: boolean | null;
          kill_chain_phase?: string | null;
          mitre_tactic?: string | null;
          mitre_technique?: string | null;
          recommended_playbook?: string | null;
          rule_id?: number | null;
          rule_level?: number | null;
          severity?: Database["public"]["Enums"]["severity_tier"];
          sla_due_at?: string | null;
          src_ip?: unknown;
          status?: Database["public"]["Enums"]["alert_status"];
          summary?: string | null;
          title?: string;
          triage_queue?: boolean;
          ts?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "alerts_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alerts_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alerts_rule_id_fkey";
            columns: ["rule_id"];
            isOneToOne: false;
            referencedRelation: "rules";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          after_state: Json | null;
          before_state: Json | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          ip: unknown;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          after_state?: Json | null;
          before_state?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          ip?: unknown;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          after_state?: Json | null;
          before_state?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          ip?: unknown;
        };
        Relationships: [];
      };
      baselines: {
        Row: {
          agent_id: string | null;
          count: number;
          distinct_src_ips: number;
          hour_histogram: number[];
          id: string;
          rule_id: number | null;
          updated_at: string;
          window_start: string;
        };
        Insert: {
          agent_id?: string | null;
          count?: number;
          distinct_src_ips?: number;
          hour_histogram?: number[];
          id?: string;
          rule_id?: number | null;
          updated_at?: string;
          window_start: string;
        };
        Update: {
          agent_id?: string | null;
          count?: number;
          distinct_src_ips?: number;
          hour_histogram?: number[];
          id?: string;
          rule_id?: number | null;
          updated_at?: string;
          window_start?: string;
        };
        Relationships: [
          {
            foreignKeyName: "baselines_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "baselines_rule_id_fkey";
            columns: ["rule_id"];
            isOneToOne: false;
            referencedRelation: "rules";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          alert_id: string | null;
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          incident_id: string | null;
        };
        Insert: {
          alert_id?: string | null;
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          incident_id?: string | null;
        };
        Update: {
          alert_id?: string | null;
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          incident_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "comments_alert_id_fkey";
            columns: ["alert_id"];
            isOneToOne: false;
            referencedRelation: "alerts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_incident_id_fkey";
            columns: ["incident_id"];
            isOneToOne: false;
            referencedRelation: "incidents";
            referencedColumns: ["id"];
          },
        ];
      };
      containment_actions: {
        Row: {
          action_type: Database["public"]["Enums"]["containment_action_type"];
          alert_id: string | null;
          created_at: string;
          executed_at: string | null;
          executed_by: string | null;
          id: string;
          incident_id: string | null;
          result: Json | null;
          rollback_token: string | null;
          status: Database["public"]["Enums"]["containment_status"];
          target: string;
        };
        Insert: {
          action_type: Database["public"]["Enums"]["containment_action_type"];
          alert_id?: string | null;
          created_at?: string;
          executed_at?: string | null;
          executed_by?: string | null;
          id?: string;
          incident_id?: string | null;
          result?: Json | null;
          rollback_token?: string | null;
          status?: Database["public"]["Enums"]["containment_status"];
          target: string;
        };
        Update: {
          action_type?: Database["public"]["Enums"]["containment_action_type"];
          alert_id?: string | null;
          created_at?: string;
          executed_at?: string | null;
          executed_by?: string | null;
          id?: string;
          incident_id?: string | null;
          result?: Json | null;
          rollback_token?: string | null;
          status?: Database["public"]["Enums"]["containment_status"];
          target?: string;
        };
        Relationships: [
          {
            foreignKeyName: "containment_actions_alert_id_fkey";
            columns: ["alert_id"];
            isOneToOne: false;
            referencedRelation: "alerts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "containment_actions_incident_id_fkey";
            columns: ["incident_id"];
            isOneToOne: false;
            referencedRelation: "incidents";
            referencedColumns: ["id"];
          },
        ];
      };
      events: {
        Row: {
          agent_id: string | null;
          agent_ip: unknown;
          agent_name: string | null;
          decoder_name: string | null;
          dst_ip: unknown;
          dst_user: string | null;
          full_log: string | null;
          id: string;
          location: string | null;
          promoted: boolean;
          raw: Json;
          rule_description: string | null;
          rule_id: number | null;
          rule_level: number | null;
          src_ip: unknown;
          src_user: string | null;
          ts: string;
        };
        Insert: {
          agent_id?: string | null;
          agent_ip?: unknown;
          agent_name?: string | null;
          decoder_name?: string | null;
          dst_ip?: unknown;
          dst_user?: string | null;
          full_log?: string | null;
          id?: string;
          location?: string | null;
          promoted?: boolean;
          raw: Json;
          rule_description?: string | null;
          rule_id?: number | null;
          rule_level?: number | null;
          src_ip?: unknown;
          src_user?: string | null;
          ts?: string;
        };
        Update: {
          agent_id?: string | null;
          agent_ip?: unknown;
          agent_name?: string | null;
          decoder_name?: string | null;
          dst_ip?: unknown;
          dst_user?: string | null;
          full_log?: string | null;
          id?: string;
          location?: string | null;
          promoted?: boolean;
          raw?: Json;
          rule_description?: string | null;
          rule_id?: number | null;
          rule_level?: number | null;
          src_ip?: unknown;
          src_user?: string | null;
          ts?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_agent_id_fkey";
            columns: ["agent_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_rule_id_fkey";
            columns: ["rule_id"];
            isOneToOne: false;
            referencedRelation: "rules";
            referencedColumns: ["id"];
          },
        ];
      };
      incident_alerts: {
        Row: {
          alert_id: string;
          incident_id: string;
        };
        Insert: {
          alert_id: string;
          incident_id: string;
        };
        Update: {
          alert_id?: string;
          incident_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "incident_alerts_alert_id_fkey";
            columns: ["alert_id"];
            isOneToOne: false;
            referencedRelation: "alerts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "incident_alerts_incident_id_fkey";
            columns: ["incident_id"];
            isOneToOne: false;
            referencedRelation: "incidents";
            referencedColumns: ["id"];
          },
        ];
      };
      incidents: {
        Row: {
          ai_narrative: string | null;
          contained_at: string | null;
          created_at: string;
          id: string;
          mitre_tactics: string[];
          mttr_seconds: number | null;
          owner_id: string | null;
          resolved_at: string | null;
          severity: Database["public"]["Enums"]["severity_tier"];
          started_at: string;
          status: Database["public"]["Enums"]["incident_status"];
          title: string;
          updated_at: string;
        };
        Insert: {
          ai_narrative?: string | null;
          contained_at?: string | null;
          created_at?: string;
          id?: string;
          mitre_tactics?: string[];
          mttr_seconds?: number | null;
          owner_id?: string | null;
          resolved_at?: string | null;
          severity?: Database["public"]["Enums"]["severity_tier"];
          started_at?: string;
          status?: Database["public"]["Enums"]["incident_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          ai_narrative?: string | null;
          contained_at?: string | null;
          created_at?: string;
          id?: string;
          mitre_tactics?: string[];
          mttr_seconds?: number | null;
          owner_id?: string | null;
          resolved_at?: string | null;
          severity?: Database["public"]["Enums"]["severity_tier"];
          started_at?: string;
          status?: Database["public"]["Enums"]["incident_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      iocs: {
        Row: {
          created_at: string;
          first_seen: string;
          id: string;
          ioc_type: Database["public"]["Enums"]["ioc_type"];
          last_seen: string;
          notes: string | null;
          reputation: number | null;
          source: string | null;
          value: string;
        };
        Insert: {
          created_at?: string;
          first_seen?: string;
          id?: string;
          ioc_type: Database["public"]["Enums"]["ioc_type"];
          last_seen?: string;
          notes?: string | null;
          reputation?: number | null;
          source?: string | null;
          value: string;
        };
        Update: {
          created_at?: string;
          first_seen?: string;
          id?: string;
          ioc_type?: Database["public"]["Enums"]["ioc_type"];
          last_seen?: string;
          notes?: string | null;
          reputation?: number | null;
          source?: string | null;
          value?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          payload: Json;
          read_at: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          payload?: Json;
          read_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          payload?: Json;
          read_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      playbook_runs: {
        Row: {
          finished_at: string | null;
          id: string;
          incident_id: string | null;
          playbook_id: string;
          started_at: string;
          status: string;
          step_log: Json;
          triggered_by: string | null;
        };
        Insert: {
          finished_at?: string | null;
          id?: string;
          incident_id?: string | null;
          playbook_id: string;
          started_at?: string;
          status?: string;
          step_log?: Json;
          triggered_by?: string | null;
        };
        Update: {
          finished_at?: string | null;
          id?: string;
          incident_id?: string | null;
          playbook_id?: string;
          started_at?: string;
          status?: string;
          step_log?: Json;
          triggered_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "playbook_runs_incident_id_fkey";
            columns: ["incident_id"];
            isOneToOne: false;
            referencedRelation: "incidents";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "playbook_runs_playbook_id_fkey";
            columns: ["playbook_id"];
            isOneToOne: false;
            referencedRelation: "playbooks";
            referencedColumns: ["id"];
          },
        ];
      };
      playbooks: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          requires_approval: boolean;
          requires_role: Database["public"]["Enums"]["app_role"];
          steps: Json;
          trigger_conditions: Json;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          requires_approval?: boolean;
          requires_role?: Database["public"]["Enums"]["app_role"];
          steps?: Json;
          trigger_conditions?: Json;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          requires_approval?: boolean;
          requires_role?: Database["public"]["Enums"]["app_role"];
          steps?: Json;
          trigger_conditions?: Json;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          shift: string | null;
          team: string | null;
          theme_preference: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          shift?: string | null;
          team?: string | null;
          theme_preference?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          shift?: string | null;
          team?: string | null;
          theme_preference?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      rules: {
        Row: {
          created_at: string;
          decoder_name: string | null;
          description: string;
          groups: string[];
          id: number;
          level: number;
          mitre_ids: string[];
          mitre_tactics: string[];
          mitre_techniques: string[];
        };
        Insert: {
          created_at?: string;
          decoder_name?: string | null;
          description: string;
          groups?: string[];
          id: number;
          level: number;
          mitre_ids?: string[];
          mitre_tactics?: string[];
          mitre_techniques?: string[];
        };
        Update: {
          created_at?: string;
          decoder_name?: string | null;
          description?: string;
          groups?: string[];
          id?: number;
          level?: number;
          mitre_ids?: string[];
          mitre_tactics?: string[];
          mitre_techniques?: string[];
        };
        Relationships: [];
      };
      simulator_settings: {
        Row: {
          enabled: boolean;
          id: number;
          rate_per_minute: number;
          scenarios: Json;
          updated_at: string;
        };
        Insert: {
          enabled?: boolean;
          id?: number;
          rate_per_minute?: number;
          scenarios?: Json;
          updated_at?: string;
        };
        Update: {
          enabled?: boolean;
          id?: number;
          rate_per_minute?: number;
          scenarios?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][];
          _user_id: string;
        };
        Returns: boolean;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      agent_status: "active" | "disconnected" | "never_connected" | "pending";
      alert_status:
        | "new"
        | "triaged"
        | "investigating"
        | "contained"
        | "eradicated"
        | "recovered"
        | "closed_resolved"
        | "closed_false_positive";
      app_role:
        | "t1_analyst"
        | "t2_analyst"
        | "t3_responder"
        | "threat_hunter"
        | "soc_manager"
        | "senior_manager"
        | "admin";
      containment_action_type:
        | "isolate_agent"
        | "block_ip_firewall"
        | "disable_ad_user"
        | "kill_process"
        | "quarantine_file"
        | "revoke_session"
        | "open_jira_ticket"
        | "notify_slack"
        | "email_stakeholder";
      containment_status:
        | "pending"
        | "approved"
        | "executing"
        | "succeeded"
        | "failed"
        | "rolled_back";
      incident_status:
        | "new"
        | "triaged"
        | "investigating"
        | "contained"
        | "eradicated"
        | "recovered"
        | "closed_resolved"
        | "closed_false_positive";
      ioc_type: "ip" | "domain" | "hash" | "user" | "url" | "email";
      severity_tier: "info" | "low" | "medium" | "high" | "critical";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      agent_status: ["active", "disconnected", "never_connected", "pending"],
      alert_status: [
        "new",
        "triaged",
        "investigating",
        "contained",
        "eradicated",
        "recovered",
        "closed_resolved",
        "closed_false_positive",
      ],
      app_role: [
        "t1_analyst",
        "t2_analyst",
        "t3_responder",
        "threat_hunter",
        "soc_manager",
        "senior_manager",
        "admin",
      ],
      containment_action_type: [
        "isolate_agent",
        "block_ip_firewall",
        "disable_ad_user",
        "kill_process",
        "quarantine_file",
        "revoke_session",
        "open_jira_ticket",
        "notify_slack",
        "email_stakeholder",
      ],
      containment_status: [
        "pending",
        "approved",
        "executing",
        "succeeded",
        "failed",
        "rolled_back",
      ],
      incident_status: [
        "new",
        "triaged",
        "investigating",
        "contained",
        "eradicated",
        "recovered",
        "closed_resolved",
        "closed_false_positive",
      ],
      ioc_type: ["ip", "domain", "hash", "user", "url", "email"],
      severity_tier: ["info", "low", "medium", "high", "critical"],
    },
  },
} as const;
