export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string
          role: "admin" | "librarian" | "assistant"
          phone: string | null
          address: string | null
          avatar_url: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name: string
          role: "admin" | "librarian" | "assistant"
          phone?: string | null
          address?: string | null
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          role?: "admin" | "librarian" | "assistant"
          phone?: string | null
          address?: string | null
          avatar_url?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      school_info: {
        Row: {
          id: string
          school_name: string
          school_code: string | null
          location: string | null
          phone: string | null
          email: string | null
          website: string | null
          principal_name: string | null
          librarian_name: string | null
          established_year: number | null
          logo_url: string | null
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          school_name: string
          school_code?: string | null
          location?: string | null
          phone?: string | null
          email?: string | null
          website?: string | null
          principal_name?: string | null
          librarian_name?: string | null
          established_year?: number | null
          logo_url?: string | null
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          school_name?: string
          school_code?: string | null
          location?: string | null
          phone?: string | null
          email?: string | null
          website?: string | null
          principal_name?: string | null
          librarian_name?: string | null
          established_year?: number | null
          logo_url?: string | null
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      departments: {
        Row: {
          id: string
          name: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          created_at?: string
        }
        Relationships: []
      }
      levels: {
        Row: {
          id: string
          name: string
          department_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          department_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          department_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "levels_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          }
        ]
      }
      classes: {
        Row: {
          id: string
          name: string
          level_id: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          level_id: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          level_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "classes_level_id_fkey"
            columns: ["level_id"]
            isOneToOne: false
            referencedRelation: "levels"
            referencedColumns: ["id"]
          }
        ]
      }
      students: {
        Row: {
          id: string
          admission_number: string
          full_name: string
          email: string | null
          phone: string | null
          class_level: string
          date_of_birth: string | null
          gender: "Male" | "Female" | "Other" | null
          address: string | null
          parent_phone: string | null
          profile_picture: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          admission_number: string
          full_name: string
          email?: string | null
          phone?: string | null
          class_level: string
          date_of_birth?: string | null
          gender?: "Male" | "Female" | "Other" | null
          address?: string | null
          parent_phone?: string | null
          profile_picture?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          admission_number?: string
          full_name?: string
          email?: string | null
          phone?: string | null
          class_level?: string
          date_of_birth?: string | null
          gender?: "Male" | "Female" | "Other" | null
          address?: string | null
          parent_phone?: string | null
          profile_picture?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      staff: {
        Row: {
          id: string
          staff_id: string
          full_name: string
          email: string | null
          phone: string | null
          position: string
          department: string | null
          date_of_joining: string | null
          date_of_birth: string | null
          gender: "Male" | "Female" | "Other" | null
          address: string | null
          profile_picture: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          staff_id: string
          full_name: string
          email?: string | null
          phone?: string | null
          position: string
          department?: string | null
          date_of_joining?: string | null
          date_of_birth?: string | null
          gender?: "Male" | "Female" | "Other" | null
          address?: string | null
          profile_picture?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          staff_id?: string
          full_name?: string
          email?: string | null
          phone?: string | null
          position?: string
          department?: string | null
          date_of_joining?: string | null
          date_of_birth?: string | null
          gender?: "Male" | "Female" | "Other" | null
          address?: string | null
          profile_picture?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      books: {
        Row: {
          id: string
          title: string
          author: string
          publisher: string | null
          publication_year: number | null
          category: string
          description: string | null
          total_copies: number
          available_copies: number
          cover_url: string | null
          location_shelf: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          author: string
          publisher?: string | null
          publication_year?: number | null
          category: string
          description?: string | null
          total_copies?: number
          available_copies?: number
          cover_url?: string | null
          location_shelf?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          author?: string
          publisher?: string | null
          publication_year?: number | null
          category?: string
          description?: string | null
          total_copies?: number
          available_copies?: number
          cover_url?: string | null
          location_shelf?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      borrowing_records: {
        Row: {
          id: string
          book_id: string
          student_id: string
          staff_id: string | null
          borrowed_by: string
          borrow_date: string
          due_date: string
          expected_return_date: string
          status: "active" | "returned" | "overdue" | "lost"
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          book_id: string
          student_id: string
          staff_id?: string | null
          borrowed_by: string
          borrow_date?: string
          due_date: string
          expected_return_date: string
          status?: "active" | "returned" | "overdue" | "lost"
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          book_id?: string
          student_id?: string
          staff_id?: string | null
          borrowed_by?: string
          borrow_date?: string
          due_date?: string
          expected_return_date?: string
          status?: "active" | "returned" | "overdue" | "lost"
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "borrowing_records_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borrowing_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "borrowing_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          }
        ]
      }
      return_records: {
        Row: {
          id: string
          borrowing_id: string
          book_id: string
          student_id: string
          staff_id: string | null
          received_by: string
          return_date: string
          condition: "good" | "damaged" | "lost"
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          borrowing_id: string
          book_id: string
          student_id: string
          staff_id?: string | null
          received_by: string
          return_date?: string
          condition: "good" | "damaged" | "lost"
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          borrowing_id?: string
          book_id?: string
          student_id?: string
          staff_id?: string | null
          received_by?: string
          return_date?: string
          condition?: "good" | "damaged" | "lost"
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "return_records_borrowing_id_fkey"
            columns: ["borrowing_id"]
            isOneToOne: false
            referencedRelation: "borrowing_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_records_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "return_records_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          }
        ]
      }
      activity_logs: {
        Row: {
          id: string
          user_id: string
          action_type: string
          table_name: string
          record_id: string
          old_data: Json | null
          new_data: Json | null
          ip_address: string | null
          user_agent: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          action_type: string
          table_name: string
          record_id: string
          old_data?: Json | null
          new_data?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          action_type?: string
          table_name?: string
          record_id?: string
          old_data?: Json | null
          new_data?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      fines: {
        Row: {
          id: string
          borrowing_id: string
          student_id: string
          staff_id: string | null
          amount: number
          reason: string
          paid: boolean
          paid_date: string | null
          paid_by: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          borrowing_id: string
          student_id: string
          staff_id?: string | null
          amount: number
          reason: string
          paid?: boolean
          paid_date?: string | null
          paid_by?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          borrowing_id?: string
          student_id?: string
          staff_id?: string | null
          amount?: number
          reason?: string
          paid?: boolean
          paid_date?: string | null
          paid_by?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fines_borrowing_id_fkey"
            columns: ["borrowing_id"]
            isOneToOne: false
            referencedRelation: "borrowing_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fines_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fines_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          }
        ]
      }
      book_reservations: {
        Row: {
          id: string
          book_id: string
          student_id: string
          staff_id: string | null
          reserved_by: string
          reserved_date: string
          expected_availability_date: string | null
          status: "pending" | "available" | "cancelled"
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          book_id: string
          student_id: string
          staff_id?: string | null
          reserved_by: string
          reserved_date?: string
          expected_availability_date?: string | null
          status?: "pending" | "available" | "cancelled"
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          book_id?: string
          student_id?: string
          staff_id?: string | null
          reserved_by?: string
          reserved_date?: string
          expected_availability_date?: string | null
          status?: "pending" | "available" | "cancelled"
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_reservations_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_reservations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "book_reservations_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}



type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"]

export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"]

export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"]

export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {},
  },
} as const
