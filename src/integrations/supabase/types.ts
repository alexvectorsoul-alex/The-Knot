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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_log: {
        Row: {
          action: string
          actor_name: string
          actor_user_id: string | null
          created_at: string
          id: string
          knot_id: string
          kind: string | null
          latitude: number | null
          longitude: number | null
          point_name: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_name: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          knot_id: string
          kind?: string | null
          latitude?: number | null
          longitude?: number | null
          point_name?: string | null
        }
        Update: {
          action?: string
          actor_name?: string
          actor_user_id?: string | null
          created_at?: string
          id?: string
          knot_id?: string
          kind?: string | null
          latitude?: number | null
          longitude?: number | null
          point_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_knot_id_fkey"
            columns: ["knot_id"]
            isOneToOne: false
            referencedRelation: "knots"
            referencedColumns: ["id"]
          },
        ]
      }
      family_links: {
        Row: {
          created_at: string
          email: string | null
          id: string
          location: string | null
          name: string
          relation: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          location?: string | null
          name: string
          relation?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          location?: string | null
          name?: string
          relation?: string
          user_id?: string
        }
        Relationships: []
      }
      knots: {
        Row: {
          code: string
          created_at: string | null
          created_by: string | null
          id: string
          name: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      map_markers: {
        Row: {
          category: Database["public"]["Enums"]["marker_category"]
          created_at: string | null
          created_by: string | null
          id: string
          knot_id: string
          latitude: number
          longitude: number
          name: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["marker_category"]
          created_at?: string | null
          created_by?: string | null
          id?: string
          knot_id: string
          latitude: number
          longitude: number
          name: string
        }
        Update: {
          category?: Database["public"]["Enums"]["marker_category"]
          created_at?: string | null
          created_by?: string | null
          id?: string
          knot_id?: string
          latitude?: number
          longitude?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "map_markers_knot_id_fkey"
            columns: ["knot_id"]
            isOneToOne: false
            referencedRelation: "knots"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          avatar_initials: string | null
          created_at: string | null
          display_name: string
          id: string
          knot_id: string
          last_check_in: string | null
          last_seen_at: string | null
          latitude: number | null
          location_updated_at: string | null
          longitude: number | null
          status: Database["public"]["Enums"]["status_type"] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_initials?: string | null
          created_at?: string | null
          display_name: string
          id?: string
          knot_id: string
          last_check_in?: string | null
          last_seen_at?: string | null
          latitude?: number | null
          location_updated_at?: string | null
          longitude?: number | null
          status?: Database["public"]["Enums"]["status_type"] | null
          user_id: string
        }
        Update: {
          avatar_initials?: string | null
          created_at?: string | null
          display_name?: string
          id?: string
          knot_id?: string
          last_check_in?: string | null
          last_seen_at?: string | null
          latitude?: number | null
          location_updated_at?: string | null
          longitude?: number | null
          status?: Database["public"]["Enums"]["status_type"] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_knot_id_fkey"
            columns: ["knot_id"]
            isOneToOne: false
            referencedRelation: "knots"
            referencedColumns: ["id"]
          },
        ]
      }
      supplies: {
        Row: {
          acquired: boolean
          category: Database["public"]["Enums"]["supply_category"]
          created_at: string | null
          have: number
          holder_id: string | null
          id: string
          name: string
          need: number
          unit: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired?: boolean
          category: Database["public"]["Enums"]["supply_category"]
          created_at?: string | null
          have?: number
          holder_id?: string | null
          id?: string
          name: string
          need?: number
          unit: string
          user_id: string
        }
        Update: {
          acquired?: boolean
          category?: Database["public"]["Enums"]["supply_category"]
          created_at?: string | null
          have?: number
          holder_id?: string | null
          id?: string
          name?: string
          need?: number
          unit?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      save_push_subscription: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string }
        Returns: undefined
      }
      adjust_supply_have: {
        Args: { p_delta: number; p_id: string }
        Returns: undefined
      }
      create_knot: {
        Args: { p_display_name: string; p_knot_name?: string }
        Returns: {
          code: string
          created_at: string | null
          created_by: string | null
          id: string
          name: string | null
        }
        SetofOptions: {
          from: "*"
          to: "knots"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      generate_knot_code: { Args: Record<PropertyKey, never>; Returns: string }
      initials_of: { Args: { p_name: string }; Returns: string }
      join_knot: {
        Args: { p_code: string; p_display_name: string }
        Returns: {
          code: string
          created_at: string | null
          created_by: string | null
          id: string
          name: string | null
        }
        SetofOptions: {
          from: "*"
          to: "knots"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      log_actor_name: { Args: { p_knot_id: string }; Returns: string }
      log_supply_have_change: {
        Args: { p_id: string; p_total_delta: number }
        Returns: undefined
      }
      my_knot_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_knot_user_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      write_activity: {
        Args: { p_action: string; p_knot_id: string }
        Returns: undefined
      }
    }
    Enums: {
      marker_category: "meeting" | "danger" | "resource" | "shelter"
      status_type: "ok" | "help" | "critical"
      supply_category:
        | "Water"
        | "Food"
        | "Medicine"
        | "Energy"
        | "Tools"
        | "Communications"
        | "Other"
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
    Enums: {
      marker_category: ["meeting", "danger", "resource", "shelter"],
      status_type: ["ok", "help", "critical"],
      supply_category: [
        "Water",
        "Food",
        "Medicine",
        "Energy",
        "Tools",
        "Communications",
        "Other",
      ],
    },
  },
} as const

