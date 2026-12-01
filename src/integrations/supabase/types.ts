export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      notification_relay_attempts: {
        Row: {
          created_at: string
          error: string | null
          event_id: string
          http_status: number | null
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          event_id: string
          http_status?: number | null
          id?: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          event_id?: string
          http_status?: number | null
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_relay_settings: {
        Row: {
          auth_header: string
          enabled: boolean
          encrypted_api_key: string
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_header?: string
          enabled?: boolean
          encrypted_api_key: string
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          auth_header?: string
          enabled?: boolean
          encrypted_api_key?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      offline_account_states: {
        Row: {
          data: NonNullable<Json>
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      offline_applied_changes: {
        Row: {
          applied_at: string
          operation_id: string
          scope: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          operation_id: string
          scope: string
        }
        Update: {
          applied_at?: string
          operation_id?: string
          scope?: string
        }
        Relationships: []
      }
      sync_devices: {
        Row: {
          created_at: string
          device_id: string
          id: string
          is_owner: boolean
          last_seen: string | null
          name: string
          platform: string
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          id?: string
          is_owner?: boolean
          last_seen?: string | null
          name?: string
          platform?: string
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: string
          is_owner?: boolean
          last_seen?: string | null
          name?: string
          platform?: string
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_devices_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "sync_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_snapshots: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          updated_at: string
          updated_by: string | null
          version: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          version?: number
          workspace_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_snapshots_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "sync_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_workspaces: {
        Row: {
          code: string
          created_at: string
          id: string
          max_devices: number
          name: string
          owner_device_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          max_devices?: number
          name?: string
          owner_device_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          max_devices?: number
          name?: string
          owner_device_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      wa_config: {
        Row: {
          access_token: string | null
          api_version: string
          business_account_id: string | null
          created_at: string
          default_lang: string
          default_template: string | null
          enabled: boolean
          id: string
          phone_number_id: string | null
          updated_at: string
          webhook_verify_token: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          api_version?: string
          business_account_id?: string | null
          created_at?: string
          default_lang?: string
          default_template?: string | null
          enabled?: boolean
          id?: string
          phone_number_id?: string | null
          updated_at?: string
          webhook_verify_token?: string | null
        }
        Update: {
          access_token?: string | null
          api_version?: string
          business_account_id?: string | null
          created_at?: string
          default_lang?: string
          default_template?: string | null
          enabled?: boolean
          id?: string
          phone_number_id?: string | null
          updated_at?: string
          webhook_verify_token?: string | null
        }
        Relationships: []
      }
      wa_events: {
        Row: {
          created_at: string
          event_type: string | null
          from_phone: string | null
          id: string
          payload: NonNullable<Json>
          provider_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type?: string | null
          from_phone?: string | null
          id?: string
          payload: NonNullable<Json>
          provider_message_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string | null
          from_phone?: string | null
          id?: string
          payload?: NonNullable<Json>
          provider_message_id?: string | null
        }
        Relationships: []
      }
      wa_messages: {
        Row: {
          body: string
          channel: string
          client_id: string | null
          client_name: string | null
          created_at: string
          error: string | null
          group_id: string | null
          id: string
          kind: string
          provider_message_id: string | null
          ref_number: string | null
          status: string
          to_phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel?: string
          client_id?: string | null
          client_name?: string | null
          created_at?: string
          error?: string | null
          group_id?: string | null
          id?: string
          kind?: string
          provider_message_id?: string | null
          ref_number?: string | null
          status?: string
          to_phone?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: string
          client_id?: string | null
          client_name?: string | null
          created_at?: string
          error?: string | null
          group_id?: string | null
          id?: string
          kind?: string
          provider_message_id?: string | null
          ref_number?: string | null
          status?: string
          to_phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      wa_recipients: {
        Row: {
          active: boolean
          client_id: string
          client_name: string | null
          created_at: string
          group_id: string | null
          group_link: string | null
          id: string
          notify_group: boolean
          notify_whatsapp: boolean
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          client_id: string
          client_name?: string | null
          created_at?: string
          group_id?: string | null
          group_link?: string | null
          id?: string
          notify_group?: boolean
          notify_whatsapp?: boolean
          phone?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          client_id?: string
          client_name?: string | null
          created_at?: string
          group_id?: string | null
          group_link?: string | null
          id?: string
          notify_group?: boolean
          notify_whatsapp?: boolean
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_account_offline_change: {
        Args: { p_changes: Json; p_operation_id: string; p_seed?: Json }
        Returns: Json
      }
      apply_workspace_offline_change: {
        Args: {
          p_changes: Json
          p_code: string
          p_device_id: string
          p_operation_id: string
          p_seed?: Json
        }
        Returns: Json
      }
      merge_offline_patch: {
        Args: { base: Json; changes: Json }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
