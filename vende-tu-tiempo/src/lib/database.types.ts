export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      admin_log: {
        Row: {
          action: string;
          admin_id: string;
          created_at: string;
          detail: string;
          id: number;
          target: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          admin_id: string;
          created_at?: string;
          detail?: string;
          id?: never;
          target?: string;
        };
        Update: {
          action?: string;
          admin_id?: string;
          created_at?: string;
          detail?: string;
          id?: never;
          target?: string;
        };
        Relationships: [];
      };
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          description: string;
          icon: string;
          id: number;
          is_active: boolean;
          name: string;
          slug: string;
          sort: number;
        };
        ComputedFields: never;
        Insert: {
          description?: string;
          icon?: string;
          id?: number;
          is_active?: boolean;
          name: string;
          slug: string;
          sort?: number;
        };
        Update: {
          description?: string;
          icon?: string;
          id?: number;
          is_active?: boolean;
          name?: string;
          slug?: string;
          sort?: number;
        };
        Relationships: [];
      };
      cities: {
        Row: {
          id: number;
          is_active: boolean;
          lat: number;
          lng: number;
          name: string;
          region_id: number;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          id?: number;
          is_active?: boolean;
          lat: number;
          lng: number;
          name: string;
          region_id: number;
          slug: string;
        };
        Update: {
          id?: number;
          is_active?: boolean;
          lat?: number;
          lng?: number;
          name?: string;
          region_id?: number;
          slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cities_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["id"];
          },
        ];
      };
      conversations: {
        Row: {
          client_id: string;
          client_read_at: string;
          created_at: string;
          id: string;
          last_message: string | null;
          last_message_at: string;
          task_id: string;
          worker_id: string;
          worker_read_at: string;
        };
        ComputedFields: never;
        Insert: {
          client_id: string;
          client_read_at?: string;
          created_at?: string;
          id?: string;
          last_message?: string | null;
          last_message_at?: string;
          task_id: string;
          worker_id: string;
          worker_read_at?: string;
        };
        Update: {
          client_id?: string;
          client_read_at?: string;
          created_at?: string;
          id?: string;
          last_message?: string | null;
          last_message_at?: string;
          task_id?: string;
          worker_id?: string;
          worker_read_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "conversations_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "conversations_worker_id_fkey";
            columns: ["worker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          id: number;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          id?: never;
          sender_id: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          id?: never;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          body: string;
          created_at: string;
          id: number;
          kind: string;
          link: string;
          read_at: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body?: string;
          created_at?: string;
          id?: never;
          kind: string;
          link?: string;
          read_at?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: never;
          kind?: string;
          link?: string;
          read_at?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_settings: {
        Row: {
          commission_bps: number;
          featured_days: number;
          featured_price: number;
          id: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          commission_bps?: number;
          featured_days?: number;
          featured_price?: number;
          id?: boolean;
          updated_at?: string;
        };
        Update: {
          commission_bps?: number;
          featured_days?: number;
          featured_price?: number;
          id?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      premium_plans: {
        Row: {
          duration_days: number;
          id: number;
          is_active: boolean;
          name: string;
          price: number;
        };
        ComputedFields: never;
        Insert: {
          duration_days: number;
          id?: number;
          is_active?: boolean;
          name: string;
          price: number;
        };
        Update: {
          duration_days?: number;
          id?: number;
          is_active?: boolean;
          name?: string;
          price?: number;
        };
        Relationships: [];
      };
      profile_services: {
        Row: {
          category_id: number;
          profile_id: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: number;
          profile_id: string;
        };
        Update: {
          category_id?: number;
          profile_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_services_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_services_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          bio: string;
          city_id: number | null;
          completed_jobs: number;
          created_at: string;
          deleted_at: string | null;
          full_name: string;
          id: string;
          is_verified: boolean;
          premium_until: string | null;
          rating_avg: number | null;
          rating_count: number;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string;
          city_id?: number | null;
          completed_jobs?: number;
          created_at?: string;
          deleted_at?: string | null;
          full_name: string;
          id: string;
          is_verified?: boolean;
          premium_until?: string | null;
          rating_avg?: number | null;
          rating_count?: number;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string;
          city_id?: number | null;
          completed_jobs?: number;
          created_at?: string;
          deleted_at?: string | null;
          full_name?: string;
          id?: string;
          is_verified?: boolean;
          premium_until?: string | null;
          rating_avg?: number | null;
          rating_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
        ];
      };
      proposals: {
        Row: {
          availability: string;
          created_at: string;
          id: string;
          message: string;
          price: number;
          status: Database["public"]["Enums"]["proposal_status"];
          task_id: string;
          updated_at: string;
          worker_id: string;
        };
        ComputedFields: never;
        Insert: {
          availability: string;
          created_at?: string;
          id?: string;
          message: string;
          price: number;
          status?: Database["public"]["Enums"]["proposal_status"];
          task_id: string;
          updated_at?: string;
          worker_id: string;
        };
        Update: {
          availability?: string;
          created_at?: string;
          id?: string;
          message?: string;
          price?: number;
          status?: Database["public"]["Enums"]["proposal_status"];
          task_id?: string;
          updated_at?: string;
          worker_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "proposals_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "proposals_worker_id_fkey";
            columns: ["worker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      regions: {
        Row: {
          id: number;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          id: number;
          name: string;
        };
        Update: {
          id?: number;
          name?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string;
          id: string;
          reason: string;
          reporter_id: string;
          resolution: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database["public"]["Enums"]["report_status"];
          task_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string;
          id?: string;
          reason: string;
          reporter_id: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          task_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          details?: string;
          id?: string;
          reason?: string;
          reporter_id?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          task_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          author_id: string;
          comment: string;
          created_at: string;
          id: string;
          rating: number;
          subject_id: string;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          comment?: string;
          created_at?: string;
          id?: string;
          rating: number;
          subject_id: string;
          task_id: string;
        };
        Update: {
          author_id?: string;
          comment?: string;
          created_at?: string;
          id?: string;
          rating?: number;
          subject_id?: string;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      task_photos: {
        Row: {
          id: string;
          path: string;
          position: number;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          path: string;
          position?: number;
          task_id: string;
        };
        Update: {
          id?: string;
          path?: string;
          position?: number;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_photos_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      task_private: {
        Row: {
          address: string;
          lat: number | null;
          lng: number | null;
          task_id: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string;
          lat?: number | null;
          lng?: number | null;
          task_id: string;
        };
        Update: {
          address?: string;
          lat?: number | null;
          lng?: number | null;
          task_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "task_private_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: true;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          accepted_proposal_id: string | null;
          agreed_price: number | null;
          approx_lat: number | null;
          approx_lng: number | null;
          assigned_at: string | null;
          assigned_worker_id: string | null;
          budget: number;
          category_id: number;
          city_id: number;
          client_id: string;
          commission_bps: number | null;
          completed_at: string | null;
          created_at: string;
          delivered_at: string | null;
          description: string;
          featured_until: string | null;
          id: string;
          involves_home_access: boolean;
          involves_money: boolean;
          involves_people_transport: boolean;
          modality: Database["public"]["Enums"]["task_modality"];
          moderation_note: string | null;
          needed_on: string;
          pricing: Database["public"]["Enums"]["task_pricing"];
          proposal_count: number;
          search_text: string;
          sector: string;
          status: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_proposal_id?: string | null;
          agreed_price?: number | null;
          approx_lat?: number | null;
          approx_lng?: number | null;
          assigned_at?: string | null;
          assigned_worker_id?: string | null;
          budget: number;
          category_id: number;
          city_id: number;
          client_id: string;
          commission_bps?: number | null;
          completed_at?: string | null;
          created_at?: string;
          delivered_at?: string | null;
          description: string;
          featured_until?: string | null;
          id?: string;
          involves_home_access?: boolean;
          involves_money?: boolean;
          involves_people_transport?: boolean;
          modality: Database["public"]["Enums"]["task_modality"];
          moderation_note?: string | null;
          needed_on: string;
          pricing: Database["public"]["Enums"]["task_pricing"];
          proposal_count?: number;
          search_text?: string;
          sector?: string;
          status?: Database["public"]["Enums"]["task_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          accepted_proposal_id?: string | null;
          agreed_price?: number | null;
          approx_lat?: number | null;
          approx_lng?: number | null;
          assigned_at?: string | null;
          assigned_worker_id?: string | null;
          budget?: number;
          category_id?: number;
          city_id?: number;
          client_id?: string;
          commission_bps?: number | null;
          completed_at?: string | null;
          created_at?: string;
          delivered_at?: string | null;
          description?: string;
          featured_until?: string | null;
          id?: string;
          involves_home_access?: boolean;
          involves_money?: boolean;
          involves_people_transport?: boolean;
          modality?: Database["public"]["Enums"]["task_modality"];
          moderation_note?: string | null;
          needed_on?: string;
          pricing?: Database["public"]["Enums"]["task_pricing"];
          proposal_count?: number;
          search_text?: string;
          sector?: string;
          status?: Database["public"]["Enums"]["task_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_accepted_proposal_fk";
            columns: ["accepted_proposal_id"];
            isOneToOne: false;
            referencedRelation: "proposals";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_assigned_worker_id_fkey";
            columns: ["assigned_worker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_city_id_fkey";
            columns: ["city_id"];
            isOneToOne: false;
            referencedRelation: "cities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tasks_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      transactions: {
        Row: {
          amount: number;
          commission_bps: number;
          created_at: string;
          duration_days: number | null;
          id: string;
          kind: Database["public"]["Enums"]["transaction_kind"];
          paid_at: string | null;
          plan_id: number | null;
          platform_amount: number;
          provider: string | null;
          provider_payment_id: string | null;
          status: Database["public"]["Enums"]["transaction_status"];
          task_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          commission_bps?: number;
          created_at?: string;
          duration_days?: number | null;
          id?: string;
          kind: Database["public"]["Enums"]["transaction_kind"];
          paid_at?: string | null;
          plan_id?: number | null;
          platform_amount: number;
          provider?: string | null;
          provider_payment_id?: string | null;
          status: Database["public"]["Enums"]["transaction_status"];
          task_id?: string | null;
          user_id: string;
        };
        Update: {
          amount?: number;
          commission_bps?: number;
          created_at?: string;
          duration_days?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["transaction_kind"];
          paid_at?: string | null;
          plan_id?: number | null;
          platform_amount?: number;
          provider?: string | null;
          provider_payment_id?: string | null;
          status?: Database["public"]["Enums"]["transaction_status"];
          task_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "transactions_plan_id_fkey";
            columns: ["plan_id"];
            isOneToOne: false;
            referencedRelation: "premium_plans";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "tasks";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      verification_requests: {
        Row: {
          created_at: string;
          id: string;
          id_front_path: string | null;
          review_note: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          selfie_path: string | null;
          status: Database["public"]["Enums"]["verification_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          id_front_path?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          selfie_path?: string | null;
          status?: Database["public"]["Enums"]["verification_status"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          id_front_path?: string | null;
          review_note?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          selfie_path?: string | null;
          status?: Database["public"]["Enums"]["verification_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "verification_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_proposal: { Args: { p_id: string }; Returns: string };
      admin_delete_term: { Args: { p_id: number }; Returns: undefined };
      admin_feature_task: {
        Args: { p_days: number; p_task_id: string };
        Returns: undefined;
      };
      admin_grant_premium: {
        Args: { p_days: number; p_user_id: string };
        Returns: undefined;
      };
      admin_list_terms: {
        Args: Record<PropertyKey, never>;
        Returns: {
          action: string;
          id: number;
          reason: string;
          term: string;
        }[];
      };
      admin_list_users: {
        Args: { p_limit?: number; p_offset?: number; p_q?: string };
        Returns: {
          city_name: string;
          completed_jobs: number;
          created_at: string;
          email: string;
          email_confirmed: boolean;
          full_name: string;
          id: string;
          is_admin: boolean;
          is_verified: boolean;
          premium_until: string;
          rating_avg: number;
          reports: number;
          suspended_reason: string;
          total: number;
        }[];
      };
      admin_moderate_task: {
        Args: { p_action: string; p_note: string; p_task_id: string };
        Returns: undefined;
      };
      admin_resolve_report: {
        Args: {
          p_id: string;
          p_note: string;
          p_status: Database["public"]["Enums"]["report_status"];
        };
        Returns: undefined;
      };
      admin_review_verification: {
        Args: { p_approve: boolean; p_id: string; p_note: string };
        Returns: undefined;
      };
      admin_save_category: {
        Args: {
          p_active: boolean;
          p_description: string;
          p_icon: string;
          p_id: number;
          p_name: string;
          p_slug: string;
          p_sort: number;
        };
        Returns: undefined;
      };
      admin_save_city: {
        Args: {
          p_active: boolean;
          p_id: number;
          p_lat: number;
          p_lng: number;
          p_name: string;
          p_region_id: number;
          p_slug: string;
        };
        Returns: undefined;
      };
      admin_save_plan: {
        Args: {
          p_active: boolean;
          p_days: number;
          p_id: number;
          p_name: string;
          p_price: number;
        };
        Returns: undefined;
      };
      admin_save_term: {
        Args: { p_action: string; p_reason: string; p_term: string };
        Returns: undefined;
      };
      admin_set_suspension: {
        Args: { p_reason: string; p_user_id: string };
        Returns: undefined;
      };
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      admin_update_settings: {
        Args: {
          p_commission_bps: number;
          p_featured_days: number;
          p_featured_price: number;
        };
        Returns: undefined;
      };
      apply_payment: {
        Args: {
          p_amount: number;
          p_payment_id: string;
          p_provider: string;
          p_status: Database["public"]["Enums"]["transaction_status"];
          p_transaction_id: string;
        };
        Returns: string;
      };
      confirm_completion: { Args: { p_task_id: string }; Returns: undefined };
      create_payment_intent: {
        Args: {
          p_kind: Database["public"]["Enums"]["transaction_kind"];
          p_plan_id: number;
          p_task_id: string;
          p_user_id: string;
        };
        Returns: {
          amount: number;
          description: string;
          transaction_id: string;
        }[];
      };
      delete_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      list_workers: {
        Args: {
          p_category_id?: number;
          p_city_id?: number;
          p_limit?: number;
          p_offset?: number;
          p_q?: string;
        };
        Returns: {
          avatar_path: string;
          bio: string;
          city_name: string;
          completed_jobs: number;
          full_name: string;
          id: string;
          is_premium: boolean;
          is_verified: boolean;
          rating_avg: number;
          rating_count: number;
          services: string[];
          total: number;
        }[];
      };
      mark_conversation_read: { Args: { p_id: string }; Returns: undefined };
      mark_delivered: { Args: { p_task_id: string }; Returns: undefined };
      mark_notifications_read: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      my_conversations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          last_message: string;
          last_message_at: string;
          other_avatar: string;
          other_id: string;
          other_name: string;
          task_id: string;
          task_status: Database["public"]["Enums"]["task_status"];
          task_title: string;
          unread: number;
        }[];
      };
      my_dashboard: { Args: Record<PropertyKey, never>; Returns: Json };
      my_status: { Args: Record<PropertyKey, never>; Returns: Json };
      my_worker_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      open_conversation: { Args: { p_proposal_id: string }; Returns: string };
      reject_delivery: {
        Args: { p_reason: string; p_task_id: string };
        Returns: undefined;
      };
      reject_proposal: { Args: { p_id: string }; Returns: undefined };
      release_assignment: {
        Args: { p_reason: string; p_task_id: string };
        Returns: undefined;
      };
      save_task: {
        Args: {
          p_address: string;
          p_budget: number;
          p_category_id: number;
          p_city_id: number;
          p_description: string;
          p_home_access: boolean;
          p_id: string;
          p_lat: number;
          p_lng: number;
          p_modality: Database["public"]["Enums"]["task_modality"];
          p_money: boolean;
          p_needed_on: string;
          p_people_transport: boolean;
          p_photos: string[];
          p_pricing: Database["public"]["Enums"]["task_pricing"];
          p_sector: string;
          p_title: string;
        };
        Returns: string;
      };
      search_tasks: {
        Args: {
          p_category_id?: number;
          p_city_id?: number;
          p_from?: string;
          p_lat?: number;
          p_limit?: number;
          p_lng?: number;
          p_max?: number;
          p_min?: number;
          p_modality?: Database["public"]["Enums"]["task_modality"];
          p_offset?: number;
          p_q?: string;
          p_radius_km?: number;
          p_sort?: string;
          p_to?: string;
        };
        Returns: Database["public"]["CompositeTypes"]["task_card"][];
        SetofOptions: {
          from: "*";
          to: "task_card";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      send_message: {
        Args: { p_body: string; p_conversation_id: string };
        Returns: number;
      };
      set_block: {
        Args: { p_blocked: boolean; p_user_id: string };
        Returns: undefined;
      };
      set_task_state: {
        Args: { p_action: string; p_id: string };
        Returns: undefined;
      };
      submit_proposal: {
        Args: {
          p_availability: string;
          p_message: string;
          p_price: number;
          p_task_id: string;
        };
        Returns: string;
      };
      submit_report: {
        Args: {
          p_details: string;
          p_reason: string;
          p_task_id: string;
          p_user_id: string;
        };
        Returns: undefined;
      };
      submit_review: {
        Args: { p_comment: string; p_rating: number; p_task_id: string };
        Returns: undefined;
      };
      submit_verification: {
        Args: { p_front: string; p_selfie: string };
        Returns: undefined;
      };
      update_profile: {
        Args: {
          p_avatar_path: string;
          p_bio: string;
          p_city_id: number;
          p_full_name: string;
          p_services: number[];
        };
        Returns: undefined;
      };
      withdraw_proposal: { Args: { p_id: string }; Returns: undefined };
    };
    Enums: {
      proposal_status: "pending" | "accepted" | "rejected" | "withdrawn";
      report_status: "open" | "resolved" | "dismissed";
      task_modality: "onsite" | "remote";
      task_pricing: "fixed" | "open";
      task_status:
        | "in_review"
        | "open"
        | "paused"
        | "assigned"
        | "delivered"
        | "completed"
        | "deleted"
        | "removed";
      transaction_kind: "job" | "featured" | "premium";
      transaction_status:
        | "recorded"
        | "pending"
        | "paid"
        | "failed"
        | "refunded";
      verification_status: "pending" | "approved" | "rejected";
    };
    CompositeTypes: {
      task_card: {
        id: string | null;
        title: string | null;
        budget: number | null;
        pricing: Database["public"]["Enums"]["task_pricing"] | null;
        modality: Database["public"]["Enums"]["task_modality"] | null;
        status: Database["public"]["Enums"]["task_status"] | null;
        needed_on: string | null;
        sector: string | null;
        approx_lat: number | null;
        approx_lng: number | null;
        created_at: string | null;
        featured: boolean | null;
        proposal_count: number | null;
        category_id: number | null;
        category_name: string | null;
        category_icon: string | null;
        category_slug: string | null;
        city_id: number | null;
        city_name: string | null;
        photo: string | null;
        distance_km: number | null;
        total: number | null;
      };
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      proposal_status: ["pending", "accepted", "rejected", "withdrawn"],
      report_status: ["open", "resolved", "dismissed"],
      task_modality: ["onsite", "remote"],
      task_pricing: ["fixed", "open"],
      task_status: [
        "in_review",
        "open",
        "paused",
        "assigned",
        "delivered",
        "completed",
        "deleted",
        "removed",
      ],
      transaction_kind: ["job", "featured", "premium"],
      transaction_status: ["recorded", "pending", "paid", "failed", "refunded"],
      verification_status: ["pending", "approved", "rejected"],
    },
  },
} as const;
