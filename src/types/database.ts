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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      tags: {
        Row: { id: string; name: string; color: string; category: string | null; user_id: string | null; created_at: string; updated_at: string }
        Insert: { name: string; color: string; id?: string; category?: string | null; user_id?: string | null; created_at?: string; updated_at?: string }
        Update: Partial<Database['public']['Tables']['tags']['Insert']>
        ComputedFields: never
        Relationships: []
      }
      application_tags: {
        Row: { application_id: string; tag_id: string; user_id: string; created_at: string }
        Insert: { application_id: string; tag_id: string; user_id?: string; created_at?: string }
        Update: Partial<Database['public']['Tables']['application_tags']['Insert']>
        ComputedFields: never
        Relationships: [
          { foreignKeyName: "application_tags_application_id_user_id_fkey"; columns: ["application_id","user_id"]; isOneToOne: false; referencedRelation: "applications"; referencedColumns: ["id","user_id"] },
          { foreignKeyName: "application_tags_tag_id_fkey"; columns: ["tag_id"]; isOneToOne: false; referencedRelation: "tags"; referencedColumns: ["id"] }
        ]
      }
      application_activities: {
        Row: {
          activity_type: string
          application_id: string
          created_at: string
          description: string | null
          id: string
          occurred_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          application_id: string
          created_at?: string
          description?: string | null
          id?: string
          occurred_at?: string
          user_id: string
        }
        Update: {
          activity_type?: string
          application_id?: string
          created_at?: string
          description?: string | null
          id?: string
          occurred_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_activities_application_owner_fkey"
            columns: ["application_id", "user_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      applications: {
        Row: {
          applied_at: string | null
          company_id: string
          company_name: string
          created_at: string
          id: string
          job_url: string | null
          last_activity_at: string
          notes: string | null
          previous_application_id: string | null
          priority: string | null
          resume_id: string | null
          role_title: string
          source: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          company_id: string
          company_name: string
          created_at?: string
          id?: string
          job_url?: string | null
          last_activity_at?: string
          notes?: string | null
          previous_application_id?: string | null
          priority?: string | null
          resume_id?: string | null
          role_title: string
          source?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          applied_at?: string | null
          company_id?: string
          company_name?: string
          created_at?: string
          id?: string
          job_url?: string | null
          last_activity_at?: string
          notes?: string | null
          previous_application_id?: string | null
          priority?: string | null
          resume_id?: string | null
          role_title?: string
          source?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_company_same_user_fkey"
            columns: ["company_id", "user_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "applications_previous_same_user_fkey"
            columns: ["previous_application_id", "user_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "applications_resume_same_user_fkey"
            columns: ["resume_id", "user_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      companies: {
        Row: {
          created_at: string
          id: string
          industry: string | null
          linkedin_url: string | null
          location: string | null
          logo_path: string | null
          name: string
          summary: string | null
          updated_at: string
          user_id: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          industry?: string | null
          linkedin_url?: string | null
          location?: string | null
          logo_path?: string | null
          name: string
          summary?: string | null
          updated_at?: string
          user_id: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          industry?: string | null
          linkedin_url?: string | null
          location?: string | null
          logo_path?: string | null
          name?: string
          summary?: string | null
          updated_at?: string
          user_id?: string
          website_url?: string | null
        }
        Relationships: []
      }
      interviews: {
        Row: {
          application_id: string
          created_at: string
          id: string
          interview_type: string | null
          interviewer_name: string | null
          location: string | null
          meeting_url: string | null
          notes: string | null
          outcome: string
          scheduled_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          id?: string
          interview_type?: string | null
          interviewer_name?: string | null
          location?: string | null
          meeting_url?: string | null
          notes?: string | null
          outcome?: string
          scheduled_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          application_id?: string
          created_at?: string
          id?: string
          interview_type?: string | null
          interviewer_name?: string | null
          location?: string | null
          meeting_url?: string | null
          notes?: string | null
          outcome?: string
          scheduled_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interviews_application_owner_fkey"
            columns: ["application_id", "user_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      offers: {
        Row: {
          application_id: string
          benefits: string | null
          bonus_amount: number | null
          compensation_period: string | null
          created_at: string
          currency: string | null
          decision_at: string | null
          expires_at: string | null
          id: string
          notes: string | null
          offered_at: string | null
          salary_amount: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          benefits?: string | null
          bonus_amount?: number | null
          compensation_period?: string | null
          created_at?: string
          currency?: string | null
          decision_at?: string | null
          expires_at?: string | null
          id?: string
          notes?: string | null
          offered_at?: string | null
          salary_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          application_id?: string
          benefits?: string | null
          bonus_amount?: number | null
          compensation_period?: string | null
          created_at?: string
          currency?: string | null
          decision_at?: string | null
          expires_at?: string | null
          id?: string
          notes?: string | null
          offered_at?: string | null
          salary_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_application_owner_fkey"
            columns: ["application_id", "user_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      resumes: {
        Row: {
          content_type: string
          created_at: string
          deleted_at: string | null
          file_name: string
          id: string
          size_bytes: number
          storage_path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_type: string
          created_at?: string
          deleted_at?: string | null
          file_name: string
          id?: string
          size_bytes: number
          storage_path: string
          user_id: string
        }
        Update: {
          content_type?: string
          created_at?: string
          deleted_at?: string | null
          file_name?: string
          id?: string
          size_bytes?: number
          storage_path?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      change_application_status: {
        Args: { p_application_id: string; p_to_status: string }
        Returns: {
          applied_at: string | null
          company_id: string
          company_name: string
          created_at: string
          id: string
          job_url: string | null
          last_activity_at: string
          notes: string | null
          previous_application_id: string | null
          priority: string | null
          resume_id: string | null
          role_title: string
          source: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_tagged_application: {
        Args: {
          p_company_name: string
          p_role_title: string
          p_id?: string
          p_status?: string
          p_job_url?: string
          p_notes?: string
          p_priority?: string
          p_resume_id?: string
          p_source?: string
          p_tags?: string[]
        }
        Returns: string
      }
      create_application: {
        Args: {
          p_company_name: string
          p_job_url?: string
          p_notes?: string
          p_priority?: string
          p_resume_id?: string
          p_role_title: string
          p_source?: string
          p_status: string
        }
        Returns: {
          applied_at: string | null
          company_id: string
          company_name: string
          created_at: string
          id: string
          job_url: string | null
          last_activity_at: string
          notes: string | null
          previous_application_id: string | null
          priority: string | null
          resume_id: string | null
          role_title: string
          source: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_allowed_status_transition: {
        Args: { from_status: string; to_status: string }
        Returns: boolean
      }
      reapply_application: {
        Args: { p_previous_application_id: string }
        Returns: {
          applied_at: string | null
          company_id: string
          company_name: string
          created_at: string
          id: string
          job_url: string | null
          last_activity_at: string
          notes: string | null
          previous_application_id: string | null
          priority: string | null
          resume_id: string | null
          role_title: string
          source: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      schedule_interview: {
        Args: {
          p_application_id: string
          p_interview_type: string
          p_interviewer_name: string
          p_location: string
          p_meeting_url: string
          p_notes: string
          p_scheduled_at: string
        }
        Returns: {
          application_id: string
          created_at: string
          id: string
          interview_type: string | null
          interviewer_name: string | null
          location: string | null
          meeting_url: string | null
          notes: string | null
          outcome: string
          scheduled_at: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "interviews"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_interview: {
        Args: {
          p_interview_id: string
          p_interview_type: string
          p_interviewer_name: string
          p_location: string
          p_meeting_url: string
          p_notes: string
          p_outcome: string
          p_scheduled_at: string
        }
        Returns: {
          application_id: string
          created_at: string
          id: string
          interview_type: string | null
          interviewer_name: string | null
          location: string | null
          meeting_url: string | null
          notes: string | null
          outcome: string
          scheduled_at: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "interviews"
          isOneToOne: true
          isSetofReturn: false
        }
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
