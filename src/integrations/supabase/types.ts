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
      appointments: {
        Row: {
          consultation_type: string
          created_at: string
          doctor_id: string
          ends_at: string
          id: string
          is_demo: boolean
          notes: string | null
          patient_id: string
          patient_name: string
          reason: string
          starts_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consultation_type?: string
          created_at?: string
          doctor_id: string
          ends_at: string
          id?: string
          is_demo?: boolean
          notes?: string | null
          patient_id: string
          patient_name?: string
          reason?: string
          starts_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          consultation_type?: string
          created_at?: string
          doctor_id?: string
          ends_at?: string
          id?: string
          is_demo?: boolean
          notes?: string | null
          patient_id?: string
          patient_name?: string
          reason?: string
          starts_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          cannot_determine: string[]
          created_at: string
          description: string
          first_aid: string[]
          id: string
          image_path: string | null
          model: string
          next_steps: string[]
          observations: string[]
          suggested_specialty: string | null
          summary: string
          urgency: string
          user_id: string
          warning_signs: string[]
        }
        ComputedFields: never
        Insert: {
          cannot_determine?: string[]
          created_at?: string
          description?: string
          first_aid?: string[]
          id?: string
          image_path?: string | null
          model?: string
          next_steps?: string[]
          observations?: string[]
          suggested_specialty?: string | null
          summary?: string
          urgency?: string
          user_id: string
          warning_signs?: string[]
        }
        Update: {
          cannot_determine?: string[]
          created_at?: string
          description?: string
          first_aid?: string[]
          id?: string
          image_path?: string | null
          model?: string
          next_steps?: string[]
          observations?: string[]
          suggested_specialty?: string | null
          summary?: string
          urgency?: string
          user_id?: string
          warning_signs?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "assessments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: string
          id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          image_path: string | null
          role: string
          thread_id: string
          urgency: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          role: string
          thread_id: string
          urgency?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_path?: string | null
          role?: string
          thread_id?: string
          urgency?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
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
        Relationships: [
          {
            foreignKeyName: "chat_threads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_availability: {
        Row: {
          day_of_week: number
          doctor_id: string
          end_time: string
          id: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          day_of_week: number
          doctor_id: string
          end_time: string
          id?: string
          start_time: string
        }
        Update: {
          day_of_week?: number
          doctor_id?: string
          end_time?: string
          id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_availability_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctor_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_profiles: {
        Row: {
          bio: string
          consultation_fee: number | null
          consultation_modes: string[]
          created_at: string
          experience_years: number
          full_name: string
          hospital_id: string | null
          id: string
          is_demo: boolean
          languages: string[]
          photo_url: string | null
          qualifications: string
          specialty_id: string | null
          updated_at: string
          user_id: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          consultation_fee?: number | null
          consultation_modes?: string[]
          created_at?: string
          experience_years?: number
          full_name: string
          hospital_id?: string | null
          id?: string
          is_demo?: boolean
          languages?: string[]
          photo_url?: string | null
          qualifications?: string
          specialty_id?: string | null
          updated_at?: string
          user_id?: string | null
          verification_status?: string
        }
        Update: {
          bio?: string
          consultation_fee?: number | null
          consultation_modes?: string[]
          created_at?: string
          experience_years?: number
          full_name?: string
          hospital_id?: string | null
          id?: string
          is_demo?: boolean
          languages?: string[]
          photo_url?: string | null
          qualifications?: string
          specialty_id?: string | null
          updated_at?: string
          user_id?: string | null
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_profiles_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_profiles_specialty_id_fkey"
            columns: ["specialty_id"]
            isOneToOne: false
            referencedRelation: "specialties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "doctor_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_verification_notes: {
        Row: {
          doctor_id: string
          notes: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          doctor_id: string
          notes?: string
          updated_at?: string
        }
        Update: {
          doctor_id?: string
          notes?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_verification_notes_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: true
            referencedRelation: "doctor_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          address: string
          bed_count: number | null
          city: string
          created_at: string
          departments: string[]
          emergency_services: boolean
          facility_type: string
          id: string
          is_active: boolean
          is_demo: boolean
          last_verified: string | null
          latitude: number
          longitude: number
          name: string
          phone: string | null
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          bed_count?: number | null
          city: string
          created_at?: string
          departments?: string[]
          emergency_services?: boolean
          facility_type?: string
          id?: string
          is_active?: boolean
          is_demo?: boolean
          last_verified?: string | null
          latitude: number
          longitude: number
          name: string
          phone?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          address?: string
          bed_count?: number | null
          city?: string
          created_at?: string
          departments?: string[]
          emergency_services?: boolean
          facility_type?: string
          id?: string
          is_active?: boolean
          is_demo?: boolean
          last_verified?: string | null
          latitude?: number
          longitude?: number
          name?: string
          phone?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          consent_ai_processing: boolean
          consent_save_history: boolean
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          language: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consent_ai_processing?: boolean
          consent_save_history?: boolean
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          is_active?: boolean
          language?: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          consent_ai_processing?: boolean
          consent_save_history?: boolean
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          language?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      role_grants: {
        Row: {
          created_at: string
          email: string
          granted_by: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          granted_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          email?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      saved_hospitals: {
        Row: {
          created_at: string
          hospital_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hospital_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          hospital_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_hospitals_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_hospitals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      specialties: {
        Row: {
          description: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: string
          name: string
        }
        Update: {
          description?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          description: string
          is_public: boolean
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          is_public?: boolean
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          description?: string
          is_public?: boolean
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff_email: { Args: { _email: string }; Returns: boolean }
      taken_slots: {
        Args: { _doctor_id: string; _from: string; _to: string }
        Returns: string[]
      }
    }
    Enums: {
      app_role: "admin" | "doctor" | "user"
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
      app_role: ["admin", "doctor", "user"],
    },
  },
} as const
