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
      guest_chat_sessions: {
        Row: {
          expires_at: string
          id: string
          last_request_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          id?: string
          last_request_at?: string | null
          token_hash: string
        }
        Update: {
          expires_at?: string
          id?: string
          last_request_at?: string | null
          token_hash?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "threads"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
        }
        Relationships: []
      }
      published_web_projects: {
        Row: {
          files: NonNullable<Json>
          id: string
          published_at: string
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          files: NonNullable<Json>
          id: string
          published_at?: string
          slug: string
          title: string
        }
        Update: {
          files?: NonNullable<Json>
          id?: string
          published_at?: string
          slug?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "published_web_projects_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "web_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      threads: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      visitor_memory_controls: {
        Row: {
          excluded_ids: string[]
          forgotten_before: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          excluded_ids?: string[]
          forgotten_before?: string | null
          visitor_id: string
        }
        Update: {
          excluded_ids?: string[]
          forgotten_before?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      web_project_reactions: {
        Row: {
          liked: boolean
          project_id: string
          visited_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          liked?: boolean
          project_id: string
          visited_at?: string
          visitor_id: string
        }
        Update: {
          liked?: boolean
          project_id?: string
          visited_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "web_project_reactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "published_web_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      web_project_secrets: {
        Row: {
          encrypted_value: string
          name: string
          project_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          encrypted_value: string
          name: string
          project_id: string
          updated_at?: string
        }
        Update: {
          encrypted_value?: string
          name?: string
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "web_project_secrets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "web_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      web_projects: {
        Row: {
          answers: NonNullable<Json>
          approved: boolean
          brief: string
          created_at: string
          files: NonNullable<Json>
          id: string
          questions: NonNullable<Json>
          repair_count: number
          revision: number
          thread_id: string
          title: string
          updated_at: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          approved?: boolean
          brief: string
          created_at?: string
          files?: NonNullable<Json>
          id?: string
          questions?: NonNullable<Json>
          repair_count?: number
          revision?: number
          thread_id: string
          title: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          answers?: NonNullable<Json>
          approved?: boolean
          brief?: string
          created_at?: string
          files?: NonNullable<Json>
          id?: string
          questions?: NonNullable<Json>
          repair_count?: number
          revision?: number
          thread_id?: string
          title?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      public_web_project_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          likes: number
          project_id: string
          visits: number
        }[]
      }
      write_owned_web_file: {
        Args: {
          p_content: string
          p_id: string
          p_path: string
          p_revision: number
          p_visitor: string
        }
        Returns: boolean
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
