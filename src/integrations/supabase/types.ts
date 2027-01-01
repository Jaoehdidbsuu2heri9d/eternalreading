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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      achievement_rewards: {
        Row: {
          achievement_id: string
          granted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          granted_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          granted_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "achievement_rewards_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      achievements: {
        Row: {
          active: boolean
          category: string
          coin_reward: number
          cosmetic_reward_id: string | null
          created_at: string
          description: string
          extra_reward: string | null
          goal: number
          hint: string | null
          icon: string
          id: string
          is_secret: boolean
          metric: string
          metric_param: string | null
          name: string
          rarity: string
          slug: string
          sort: number
          title_reward: string | null
          unlock_text: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          coin_reward?: number
          cosmetic_reward_id?: string | null
          created_at?: string
          description: string
          extra_reward?: string | null
          goal: number
          hint?: string | null
          icon?: string
          id?: string
          is_secret?: boolean
          metric: string
          metric_param?: string | null
          name: string
          rarity?: string
          slug: string
          sort?: number
          title_reward?: string | null
          unlock_text?: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          active?: boolean
          category?: string
          coin_reward?: number
          cosmetic_reward_id?: string | null
          created_at?: string
          description?: string
          extra_reward?: string | null
          goal?: number
          hint?: string | null
          icon?: string
          id?: string
          is_secret?: boolean
          metric?: string
          metric_param?: string | null
          name?: string
          rarity?: string
          slug?: string
          sort?: number
          title_reward?: string | null
          unlock_text?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "achievements_cosmetic_reward_id_fkey"
            columns: ["cosmetic_reward_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          chapter_id: string | null
          created_at: string
          data: NonNullable<Json>
          id: string
          kind: string
          manga_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind: string
          manga_id?: string | null
          user_id: string
        }
        Update: {
          chapter_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          kind?: string
          manga_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_user_id?: string | null
        }
        Relationships: []
      }
      ball_guests: {
        Row: {
          introduced: boolean
          joined: string
          last_try: string | null
          uid: string
        }
        ComputedFields: never
        Insert: {
          introduced?: boolean
          joined?: string
          last_try?: string | null
          uid: string
        }
        Update: {
          introduced?: boolean
          joined?: string
          last_try?: string | null
          uid?: string
        }
        Relationships: [
          {
            foreignKeyName: "ball_guests_uid_fkey"
            columns: ["uid"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ball_log: {
        Row: {
          amount: number
          items: string[]
          kind: string
          label: string
          ref: string
          result: string | null
          stamp: string
          token: string | null
          uid: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          items?: string[]
          kind: string
          label: string
          ref: string
          result?: string | null
          stamp?: string
          token?: string | null
          uid: string
        }
        Update: {
          amount?: number
          items?: string[]
          kind?: string
          label?: string
          ref?: string
          result?: string | null
          stamp?: string
          token?: string | null
          uid?: string
        }
        Relationships: [
          {
            foreignKeyName: "ball_log_uid_fkey"
            columns: ["uid"]
            isOneToOne: false
            referencedRelation: "ball_guests"
            referencedColumns: ["uid"]
          },
        ]
      }
      ball_mail: {
        Row: {
          letter: string
          opened: string | null
          received: string | null
          uid: string
        }
        ComputedFields: never
        Insert: {
          letter: string
          opened?: string | null
          received?: string | null
          uid: string
        }
        Update: {
          letter?: string
          opened?: string | null
          received?: string | null
          uid?: string
        }
        Relationships: [
          {
            foreignKeyName: "ball_mail_letter_fkey"
            columns: ["letter"]
            isOneToOne: false
            referencedRelation: "ball_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_mail_uid_fkey"
            columns: ["uid"]
            isOneToOne: false
            referencedRelation: "ball_guests"
            referencedColumns: ["uid"]
          },
        ]
      }
      ball_memories: {
        Row: {
          body: string
          featured: boolean
          hidden: boolean
          id: string
          stamp: string
          uid: string
        }
        ComputedFields: never
        Insert: {
          body: string
          featured?: boolean
          hidden?: boolean
          id?: string
          stamp?: string
          uid: string
        }
        Update: {
          body?: string
          featured?: boolean
          hidden?: boolean
          id?: string
          stamp?: string
          uid?: string
        }
        Relationships: [
          {
            foreignKeyName: "ball_memories_uid_fkey"
            columns: ["uid"]
            isOneToOne: false
            referencedRelation: "ball_guests"
            referencedColumns: ["uid"]
          },
        ]
      }
      ball_reactions: {
        Row: {
          kind: string
          memory: string
          uid: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          memory: string
          uid: string
        }
        Update: {
          kind?: string
          memory?: string
          uid?: string
        }
        Relationships: [
          {
            foreignKeyName: "ball_reactions_memory_fkey"
            columns: ["memory"]
            isOneToOne: false
            referencedRelation: "ball_memories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_reactions_uid_fkey"
            columns: ["uid"]
            isOneToOne: false
            referencedRelation: "ball_guests"
            referencedColumns: ["uid"]
          },
        ]
      }
      ball_rules: {
        Row: {
          active: boolean
          body: string
          day: number
          id: string
          kind: string
          name: string
          spec: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body?: string
          day: number
          id: string
          kind: string
          name: string
          spec?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          body?: string
          day?: number
          id?: string
          kind?: string
          name?: string
          spec?: NonNullable<Json>
        }
        Relationships: []
      }
      billing_customers: {
        Row: {
          created_at: string
          external_customer_id: string
          provider: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_customer_id: string
          provider: string
          user_id: string
        }
        Update: {
          created_at?: string
          external_customer_id?: string
          provider?: string
          user_id?: string
        }
        Relationships: []
      }
      chapter_pages: {
        Row: {
          chapter_id: string
          id: string
          image_url: string
          page_number: number
        }
        ComputedFields: never
        Insert: {
          chapter_id: string
          id?: string
          image_url: string
          page_number: number
        }
        Update: {
          chapter_id?: string
          id?: string
          image_url?: string
          page_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "chapter_pages_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_read_sessions: {
        Row: {
          chapter_id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter_id: string
          started_at?: string
          user_id: string
        }
        Update: {
          chapter_id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_read_sessions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_reads: {
        Row: {
          chapter_id: string
          manga_id: string
          read_at: string
          read_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter_id: string
          manga_id: string
          read_at?: string
          read_on?: string
          user_id: string
        }
        Update: {
          chapter_id?: string
          manga_id?: string
          read_at?: string
          read_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_reads_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_reads_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          manga_id: string
          number: number
          published_at: string
          scan_id: string | null
          status: string
          title: string | null
          volume: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          manga_id: string
          number: number
          published_at?: string
          scan_id?: string | null
          status?: string
          title?: string | null
          volume?: string | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          manga_id?: string
          number?: number
          published_at?: string
          scan_id?: string | null
          status?: string
          title?: string | null
          volume?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapters_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapters_scan_id_fkey"
            columns: ["scan_id"]
            isOneToOne: false
            referencedRelation: "scans"
            referencedColumns: ["id"]
          },
        ]
      }
      class_read_receipts: {
        Row: {
          badge: string
          chapter: string
          day: string
          person: string
          work: string
        }
        ComputedFields: never
        Insert: {
          badge: string
          chapter: string
          day: string
          person: string
          work: string
        }
        Update: {
          badge?: string
          chapter?: string
          day?: string
          person?: string
          work?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          actor_id: string | null
          amount: number
          balance_after: number
          cosmetic_id: string | null
          created_at: string
          id: string
          reason: string | null
          ref: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          amount: number
          balance_after: number
          cosmetic_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          ref?: string | null
          source: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          amount?: number
          balance_after?: number
          cosmetic_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          ref?: string | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_transactions_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      coin_wallets: {
        Row: {
          balance: number
          earned: number
          spent: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          earned?: number
          spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          earned?: number
          spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      comment_bans: {
        Row: {
          created_at: string
          created_by: string | null
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          body: string
          chapter_id: string | null
          created_at: string
          edited_at: string | null
          hidden: boolean
          id: string
          is_spoiler: boolean
          manga_id: string
          parent_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chapter_id?: string | null
          created_at?: string
          edited_at?: string | null
          hidden?: boolean
          id?: string
          is_spoiler?: boolean
          manga_id: string
          parent_id?: string | null
          user_id: string
        }
        Update: {
          body?: string
          chapter_id?: string | null
          created_at?: string
          edited_at?: string | null
          hidden?: boolean
          id?: string
          is_spoiler?: boolean
          manga_id?: string
          parent_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      cosmetic_collections: {
        Row: {
          accent: string
          active: boolean
          category: string
          description: string
          name: string
          required_slots: string[] | null
          secondary: string
          slug: string
          sort: number
          work_id: string | null
        }
        ComputedFields: never
        Insert: {
          accent: string
          active?: boolean
          category: string
          description: string
          name: string
          required_slots?: string[] | null
          secondary: string
          slug: string
          sort?: number
          work_id?: string | null
        }
        Update: {
          accent?: string
          active?: boolean
          category?: string
          description?: string
          name?: string
          required_slots?: string[] | null
          secondary?: string
          slug?: string
          sort?: number
          work_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cosmetic_collections_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      cosmetic_events: {
        Row: {
          action: string
          cosmetic_id: string
          created_at: string
          id: string
          price: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          cosmetic_id: string
          created_at?: string
          id?: string
          price?: number | null
          user_id: string
        }
        Update: {
          action?: string
          cosmetic_id?: string
          created_at?: string
          id?: string
          price?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cosmetic_events_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      cosmetics: {
        Row: {
          active: boolean
          after_event: string
          animation: string
          availability: string
          coin_price: number | null
          collection_slug: string | null
          created_at: string
          description: string
          edition_size: number | null
          effect: NonNullable<Json>
          ends_at: string | null
          event_slug: string | null
          exclusive_tag: string | null
          featured: boolean
          frame_category: string | null
          frame_work_id: string | null
          id: string
          in_shop: boolean
          keep_after_plan: boolean
          kind: string
          media_path: string | null
          media_type: string
          media_url: string | null
          name: string
          preview: string
          rarity: string
          released_at: string
          required_achievement_id: string | null
          required_level: number
          required_plan: Database["public"]["Enums"]["plan_tier"]
          slug: string
          sold: number
          sort: number
          starts_at: string | null
          stock: number | null
          updated_at: string
          cosmetic_available: boolean | null
        }
        ComputedFields: "cosmetic_available"
        Insert: {
          active?: boolean
          after_event?: string
          animation?: string
          availability?: string
          coin_price?: number | null
          collection_slug?: string | null
          created_at?: string
          description: string
          edition_size?: number | null
          effect?: NonNullable<Json>
          ends_at?: string | null
          event_slug?: string | null
          exclusive_tag?: string | null
          featured?: boolean
          frame_category?: string | null
          frame_work_id?: string | null
          id?: string
          in_shop?: boolean
          keep_after_plan?: boolean
          kind: string
          media_path?: string | null
          media_type?: string
          media_url?: string | null
          name: string
          preview: string
          rarity?: string
          released_at?: string
          required_achievement_id?: string | null
          required_level?: number
          required_plan?: Database["public"]["Enums"]["plan_tier"]
          slug: string
          sold?: number
          sort?: number
          starts_at?: string | null
          stock?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          after_event?: string
          animation?: string
          availability?: string
          coin_price?: number | null
          collection_slug?: string | null
          created_at?: string
          description?: string
          edition_size?: number | null
          effect?: NonNullable<Json>
          ends_at?: string | null
          event_slug?: string | null
          exclusive_tag?: string | null
          featured?: boolean
          frame_category?: string | null
          frame_work_id?: string | null
          id?: string
          in_shop?: boolean
          keep_after_plan?: boolean
          kind?: string
          media_path?: string | null
          media_type?: string
          media_url?: string | null
          name?: string
          preview?: string
          rarity?: string
          released_at?: string
          required_achievement_id?: string | null
          required_level?: number
          required_plan?: Database["public"]["Enums"]["plan_tier"]
          slug?: string
          sold?: number
          sort?: number
          starts_at?: string | null
          stock?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cosmetics_collection_slug_fkey"
            columns: ["collection_slug"]
            isOneToOne: false
            referencedRelation: "cosmetic_collections"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "cosmetics_frame_category_fkey"
            columns: ["frame_category"]
            isOneToOne: false
            referencedRelation: "frame_categories"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "cosmetics_frame_work_id_fkey"
            columns: ["frame_work_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cosmetics_required_achievement_id_fkey"
            columns: ["required_achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      donations: {
        Row: {
          amount_cents: number
          billing_type: string
          confirmed_at: string | null
          created_at: string
          currency: string
          external_customer_id: string | null
          external_id: string | null
          id: string
          invoice_url: string | null
          provider: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          billing_type?: string
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          external_customer_id?: string | null
          external_id?: string | null
          id?: string
          invoice_url?: string | null
          provider?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          billing_type?: string
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          external_customer_id?: string | null
          external_id?: string | null
          id?: string
          invoice_url?: string | null
          provider?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dragon_sequence_days: {
        Row: {
          created_at: string
          points_awarded: number
          read_on: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          points_awarded?: number
          read_on: string
          user_id: string
        }
        Update: {
          created_at?: string
          points_awarded?: number
          read_on?: string
          user_id?: string
        }
        Relationships: []
      }
      eternal_award_results: {
        Row: {
          closed_at: string
          edition: string
          podium: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          closed_at?: string
          edition: string
          podium: NonNullable<Json>
        }
        Update: {
          closed_at?: string
          edition?: string
          podium?: NonNullable<Json>
        }
        Relationships: []
      }
      eternal_award_votes: {
        Row: {
          cast_at: string
          edition: string
          manga_id: string
          team: boolean
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          cast_at: string
          edition: string
          manga_id: string
          team: boolean
          voter_id: string
        }
        Update: {
          cast_at?: string
          edition?: string
          manga_id?: string
          team?: boolean
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "eternal_award_votes_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participations: {
        Row: {
          created_at: string
          created_by: string | null
          event_name: string
          event_slug: string
          id: string
          rewards: number
          user_id: string
          won: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_name: string
          event_slug: string
          id?: string
          rewards?: number
          user_id: string
          won?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_name?: string
          event_slug?: string
          id?: string
          rewards?: number
          user_id?: string
          won?: boolean
        }
        Relationships: []
      }
      faction_mission_completions: {
        Row: {
          completed_at: string
          faction_slug: string
          id: string
          mission_key: string
          period_start: string
          points_awarded: number
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          faction_slug: string
          id?: string
          mission_key: string
          period_start: string
          points_awarded: number
          season_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          faction_slug?: string
          id?: string
          mission_key?: string
          period_start?: string
          points_awarded?: number
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faction_mission_completions_faction_slug_fkey"
            columns: ["faction_slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "faction_mission_completions_mission_key_fkey"
            columns: ["mission_key"]
            isOneToOne: false
            referencedRelation: "faction_missions"
            referencedColumns: ["mission_key"]
          },
          {
            foreignKeyName: "faction_mission_completions_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "faction_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      faction_missions: {
        Row: {
          active: boolean
          cadence: string
          description: string
          mission_key: string
          reward_points: number
          sort_order: number
          target_count: number
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cadence: string
          description: string
          mission_key: string
          reward_points: number
          sort_order?: number
          target_count: number
          title: string
        }
        Update: {
          active?: boolean
          cadence?: string
          description?: string
          mission_key?: string
          reward_points?: number
          sort_order?: number
          target_count?: number
          title?: string
        }
        Relationships: []
      }
      faction_season_members: {
        Row: {
          chapters_read: number
          contribution_points: number
          faction_slug: string
          joined_at: string
          last_activity_at: string | null
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapters_read?: number
          contribution_points?: number
          faction_slug: string
          joined_at?: string
          last_activity_at?: string | null
          season_id: string
          user_id: string
        }
        Update: {
          chapters_read?: number
          contribution_points?: number
          faction_slug?: string
          joined_at?: string
          last_activity_at?: string | null
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faction_season_members_faction_slug_fkey"
            columns: ["faction_slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "faction_season_members_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "faction_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      faction_season_rewards: {
        Row: {
          cosmetic_id: string | null
          faction_slug: string
          granted_at: string
          reward_key: string
          season_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_id?: string | null
          faction_slug: string
          granted_at?: string
          reward_key: string
          season_id: string
          user_id: string
        }
        Update: {
          cosmetic_id?: string | null
          faction_slug?: string
          granted_at?: string
          reward_key?: string
          season_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faction_season_rewards_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faction_season_rewards_faction_slug_fkey"
            columns: ["faction_slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "faction_season_rewards_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "faction_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      faction_season_scores: {
        Row: {
          chapters_read: number
          faction_slug: string
          points: number
          season_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chapters_read?: number
          faction_slug: string
          points?: number
          season_id: string
          updated_at?: string
        }
        Update: {
          chapters_read?: number
          faction_slug?: string
          points?: number
          season_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "faction_season_scores_faction_slug_fkey"
            columns: ["faction_slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "faction_season_scores_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "faction_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      faction_seasons: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          end_at: string
          id: string
          name: string
          start_at: string
          status: string
          winner_slug: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          end_at: string
          id?: string
          name: string
          start_at?: string
          status?: string
          winner_slug?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          end_at?: string
          id?: string
          name?: string
          start_at?: string
          status?: string
          winner_slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "faction_seasons_winner_slug_fkey"
            columns: ["winner_slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      factions: {
        Row: {
          accent_color: string
          active: boolean
          admission: string
          banner: string
          created_at: string
          description: string
          emblem: string
          founder: string
          founder_title: string
          gradient_class: string
          guild_style: NonNullable<Json>
          guild_tag: string
          guild_xp: number
          lore: string
          motto: string
          name: string
          official: boolean
          short_name: string
          slug: string
          sort_order: number
          virtues: string[]
        }
        ComputedFields: never
        Insert: {
          accent_color: string
          active?: boolean
          admission?: string
          banner?: string
          created_at?: string
          description: string
          emblem: string
          founder: string
          founder_title: string
          gradient_class: string
          guild_style?: NonNullable<Json>
          guild_tag: string
          guild_xp?: number
          lore: string
          motto: string
          name: string
          official?: boolean
          short_name: string
          slug: string
          sort_order: number
          virtues?: string[]
        }
        Update: {
          accent_color?: string
          active?: boolean
          admission?: string
          banner?: string
          created_at?: string
          description?: string
          emblem?: string
          founder?: string
          founder_title?: string
          gradient_class?: string
          guild_style?: NonNullable<Json>
          guild_tag?: string
          guild_xp?: number
          lore?: string
          motto?: string
          name?: string
          official?: boolean
          short_name?: string
          slug?: string
          sort_order?: number
          virtues?: string[]
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          manga_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          manga_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          manga_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_comments: {
        Row: {
          body: string
          created_at: string
          edited_at: string | null
          hidden: boolean
          id: string
          is_spoiler: boolean
          parent_id: string | null
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          edited_at?: string | null
          hidden?: boolean
          id?: string
          is_spoiler?: boolean
          parent_id?: string | null
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          edited_at?: string | null
          hidden?: boolean
          id?: string
          is_spoiler?: boolean
          parent_id?: string | null
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "feed_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "feed_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_posts: {
        Row: {
          body: string
          category: string | null
          chapter_id: string | null
          created_at: string
          hidden: boolean
          id: string
          image_path: string | null
          is_spoiler: boolean
          manga_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          category?: string | null
          chapter_id?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          image_path?: string | null
          is_spoiler?: boolean
          manga_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          category?: string | null
          chapter_id?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          image_path?: string | null
          is_spoiler?: boolean
          manga_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_posts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_posts_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_reactions: {
        Row: {
          created_at: string
          post_id: string
          reaction: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          reaction: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "feed_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_reports: {
        Row: {
          comment_id: string | null
          created_at: string
          id: string
          post_id: string | null
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          comment_id?: string | null
          created_at?: string
          id?: string
          post_id?: string | null
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "feed_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "feed_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feed_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_post_stats"
            referencedColumns: ["post_id"]
          },
          {
            foreignKeyName: "feed_reports_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "feed_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: []
      }
      frame_categories: {
        Row: {
          active: boolean
          created_at: string
          name: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          name: string
          slug: string
          sort?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          name?: string
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      frame_wishes: {
        Row: {
          cosmetic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_id: string
          user_id?: string
        }
        Update: {
          cosmetic_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "frame_wishes_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      genres: {
        Row: {
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          slug: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      guild_access: {
        Row: {
          kind: string
          person: string
          sent_at: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          person: string
          sent_at?: string
          slug: string
        }
        Update: {
          kind?: string
          person?: string
          sent_at?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "guild_access_slug_fkey"
            columns: ["slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      guild_archive: {
        Row: {
          chapters: number | null
          person: string
          score: number
          season: string | null
          seasonal: number | null
          slug: string
        }
        ComputedFields: never
        Insert: {
          chapters?: number | null
          person: string
          score: number
          season?: string | null
          seasonal?: number | null
          slug: string
        }
        Update: {
          chapters?: number | null
          person?: string
          score?: number
          season?: string | null
          seasonal?: number | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "guild_archive_slug_fkey"
            columns: ["slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      guild_feed: {
        Row: {
          activity: boolean
          author: string | null
          body: string
          id: string
          sent_at: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          activity: boolean
          author?: string | null
          body: string
          id?: string
          sent_at?: string
          slug: string
        }
        Update: {
          activity?: boolean
          author?: string | null
          body?: string
          id?: string
          sent_at?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "guild_feed_slug_fkey"
            columns: ["slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      guild_halls: {
        Row: {
          created_at: string
          creator: string | null
          notice: string
          slug: string
          treasury: number
          unlocks: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator?: string | null
          notice?: string
          slug: string
          treasury?: number
          unlocks?: string[]
        }
        Update: {
          created_at?: string
          creator?: string | null
          notice?: string
          slug?: string
          treasury?: number
          unlocks?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "guild_halls_slug_fkey"
            columns: ["slug"]
            isOneToOne: true
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      guild_weeks: {
        Row: {
          person: string
          score: number
          slug: string
          week: string
        }
        ComputedFields: never
        Insert: {
          person: string
          score: number
          slug: string
          week: string
        }
        Update: {
          person?: string
          score?: number
          slug?: string
          week?: string
        }
        Relationships: [
          {
            foreignKeyName: "guild_weeks_slug_fkey"
            columns: ["slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      home_features: {
        Row: {
          art: string | null
          exclusive: boolean
          manga_id: string
          trailer: string | null
        }
        ComputedFields: never
        Insert: {
          art?: string | null
          exclusive?: boolean
          manga_id: string
          trailer?: string | null
        }
        Update: {
          art?: string | null
          exclusive?: boolean
          manga_id?: string
          trailer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "home_features_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: true
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      home_sharing: {
        Row: {
          reader: string
          since: string
        }
        ComputedFields: never
        Insert: {
          reader: string
          since?: string
        }
        Update: {
          reader?: string
          since?: string
        }
        Relationships: []
      }
      immortal_talents: {
        Row: {
          credited: number
          ranks: number[]
          reward_day: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credited?: number
          ranks: number[]
          reward_day?: string | null
          user_id: string
        }
        Update: {
          credited?: number
          ranks?: number[]
          reward_day?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "immortal_talents_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_code_uses: {
        Row: {
          id: string
          invite_code_id: string
          used_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          invite_code_id: string
          used_at?: string
          user_id: string
        }
        Update: {
          id?: string
          invite_code_id?: string
          used_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invite_code_uses_invite_code_id_fkey"
            columns: ["invite_code_id"]
            isOneToOne: false
            referencedRelation: "invite_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          active: boolean
          code: string
          connect_owner: string | null
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          max_uses: number
          uses: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          connect_owner?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number
          uses?: number
        }
        Update: {
          active?: boolean
          code?: string
          connect_owner?: string | null
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          max_uses?: number
          uses?: number
        }
        Relationships: []
      }
      launch_seal: {
        Row: {
          sealed: boolean
        }
        ComputedFields: never
        Insert: {
          sealed: boolean
        }
        Update: {
          sealed?: boolean
        }
        Relationships: []
      }
      library_collection_items: {
        Row: {
          collection_id: string
          created_at: string
          manga_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          collection_id: string
          created_at?: string
          manga_id: string
          user_id: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          manga_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_collection_items_collection_id_user_id_fkey"
            columns: ["collection_id", "user_id"]
            isOneToOne: false
            referencedRelation: "library_collections"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "library_collection_items_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      library_collections: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_collections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      library_entries: {
        Row: {
          manga_id: string
          rating: number | null
          reading_status: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          manga_id: string
          rating?: number | null
          reading_status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          manga_id?: string
          rating?: number | null
          reading_status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "library_entries_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      life_audio: {
        Row: {
          clip: string
          comment_id: string
          mime: string
          peaks: number[]
        }
        ComputedFields: never
        Insert: {
          clip: string
          comment_id: string
          mime: string
          peaks: number[]
        }
        Update: {
          clip?: string
          comment_id?: string
          mime?: string
          peaks?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "life_audio_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: true
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      loot_crate_rewards: {
        Row: {
          active: boolean
          coin_amount: number | null
          cosmetic_id: string | null
          crate_type_id: string
          created_at: string
          id: string
          reward_type: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          coin_amount?: number | null
          cosmetic_id?: string | null
          crate_type_id: string
          created_at?: string
          id?: string
          reward_type: string
          weight?: number
        }
        Update: {
          active?: boolean
          coin_amount?: number | null
          cosmetic_id?: string | null
          crate_type_id?: string
          created_at?: string
          id?: string
          reward_type?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "loot_crate_rewards_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loot_crate_rewards_crate_type_id_fkey"
            columns: ["crate_type_id"]
            isOneToOne: false
            referencedRelation: "loot_crate_types"
            referencedColumns: ["id"]
          },
        ]
      }
      loot_crate_types: {
        Row: {
          active: boolean
          coin_price: number | null
          created_at: string
          description: string
          drop_weight: number
          event_kind: string | null
          id: string
          in_shop: boolean
          name: string
          rarity: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          coin_price?: number | null
          created_at?: string
          description?: string
          drop_weight?: number
          event_kind?: string | null
          id?: string
          in_shop?: boolean
          name: string
          rarity: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          coin_price?: number | null
          created_at?: string
          description?: string
          drop_weight?: number
          event_kind?: string | null
          id?: string
          in_shop?: boolean
          name?: string
          rarity?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      loot_openings: {
        Row: {
          coins_awarded: number
          cosmetic_id: string | null
          crate_id: string
          created_at: string
          duplicate_converted: boolean
          id: string
          reward_description: string
          reward_metadata: NonNullable<Json>
          reward_name: string
          reward_preview: string | null
          reward_rarity: string
          reward_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coins_awarded?: number
          cosmetic_id?: string | null
          crate_id: string
          created_at?: string
          duplicate_converted?: boolean
          id?: string
          reward_description?: string
          reward_metadata?: NonNullable<Json>
          reward_name: string
          reward_preview?: string | null
          reward_rarity: string
          reward_type: string
          user_id: string
        }
        Update: {
          coins_awarded?: number
          cosmetic_id?: string | null
          crate_id?: string
          created_at?: string
          duplicate_converted?: boolean
          id?: string
          reward_description?: string
          reward_metadata?: NonNullable<Json>
          reward_name?: string
          reward_preview?: string | null
          reward_rarity?: string
          reward_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loot_openings_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loot_openings_crate_id_fkey"
            columns: ["crate_id"]
            isOneToOne: true
            referencedRelation: "user_loot_crates"
            referencedColumns: ["id"]
          },
        ]
      }
      loot_settings: {
        Row: {
          drop_chance_percent: number
          duplicate_coin_compensation: number
          enabled: boolean
          id: number
          max_daily_drops: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          drop_chance_percent?: number
          duplicate_coin_compensation?: number
          enabled?: boolean
          id?: number
          max_daily_drops?: number
          updated_at?: string
        }
        Update: {
          drop_chance_percent?: number
          duplicate_coin_compensation?: number
          enabled?: boolean
          id?: number
          max_daily_drops?: number
          updated_at?: string
        }
        Relationships: []
      }
      manga: {
        Row: {
          age_rating: string | null
          alt_title: string | null
          artist: string | null
          author: string | null
          banner_url: string | null
          cover_url: string | null
          created_at: string
          deleted_at: string | null
          featured: boolean
          id: string
          published: boolean
          scan_id: string | null
          slug: string
          status: Database["public"]["Enums"]["manga_status"]
          synopsis: string | null
          tags: string[]
          title: string
          type: Database["public"]["Enums"]["manga_type"]
          updated_at: string
          views: number
          year: number | null
        }
        ComputedFields: never
        Insert: {
          age_rating?: string | null
          alt_title?: string | null
          artist?: string | null
          author?: string | null
          banner_url?: string | null
          cover_url?: string | null
          created_at?: string
          deleted_at?: string | null
          featured?: boolean
          id?: string
          published?: boolean
          scan_id?: string | null
          slug: string
          status?: Database["public"]["Enums"]["manga_status"]
          synopsis?: string | null
          tags?: string[]
          title: string
          type?: Database["public"]["Enums"]["manga_type"]
          updated_at?: string
          views?: number
          year?: number | null
        }
        Update: {
          age_rating?: string | null
          alt_title?: string | null
          artist?: string | null
          author?: string | null
          banner_url?: string | null
          cover_url?: string | null
          created_at?: string
          deleted_at?: string | null
          featured?: boolean
          id?: string
          published?: boolean
          scan_id?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["manga_status"]
          synopsis?: string | null
          tags?: string[]
          title?: string
          type?: Database["public"]["Enums"]["manga_type"]
          updated_at?: string
          views?: number
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "manga_scan_id_fkey"
            columns: ["scan_id"]
            isOneToOne: false
            referencedRelation: "scans"
            referencedColumns: ["id"]
          },
        ]
      }
      manga_genres: {
        Row: {
          genre_id: string
          manga_id: string
        }
        ComputedFields: never
        Insert: {
          genre_id: string
          manga_id: string
        }
        Update: {
          genre_id?: string
          manga_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manga_genres_genre_id_fkey"
            columns: ["genre_id"]
            isOneToOne: false
            referencedRelation: "genres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manga_genres_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          archived: boolean
          body: string | null
          campaign: string | null
          category: string
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          body?: string | null
          campaign?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          archived?: boolean
          body?: string | null
          campaign?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      outfit_presets: {
        Row: {
          items: string[]
          name: string
          tuning: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          items: string[]
          name: string
          tuning?: Json | null
          user_id: string
        }
        Update: {
          items?: string[]
          name?: string
          tuning?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          created_at: string
          error: string | null
          event_id: string
          event_type: string
          id: string
          payload: NonNullable<Json>
          processed: boolean
          provider: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          event_id: string
          event_type: string
          id?: string
          payload: NonNullable<Json>
          processed?: boolean
          provider: string
        }
        Update: {
          created_at?: string
          error?: string | null
          event_id?: string
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          provider?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_cents: number
          billing_type: string | null
          created_at: string
          due_date: string | null
          external_id: string
          id: string
          invoice_url: string | null
          paid_at: string | null
          provider: string
          status: string
          subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          billing_type?: string | null
          created_at?: string
          due_date?: string | null
          external_id: string
          id?: string
          invoice_url?: string | null
          paid_at?: string | null
          provider: string
          status: string
          subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          billing_type?: string | null
          created_at?: string
          due_date?: string | null
          external_id?: string
          id?: string
          invoice_url?: string | null
          paid_at?: string | null
          provider?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      peer_limits: {
        Row: {
          kind: string
          person: string
          started: string
          uses: number
        }
        ComputedFields: never
        Insert: {
          kind: string
          person: string
          started: string
          uses: number
        }
        Update: {
          kind?: string
          person?: string
          started?: string
          uses?: number
        }
        Relationships: []
      }
      peer_links: {
        Row: {
          a: string
          accepted: boolean
          b: string
          block_a: boolean
          block_b: boolean
          changed: string
          chapter: string | null
          expires: string | null
          friends_since: string | null
          host: string | null
          page_a: number | null
          page_b: number | null
          ping_a: string | null
          ping_b: string | null
          proposal: string | null
          requested: string | null
          room: string | null
          show_a: boolean
          show_b: boolean
          thread: string | null
          together_since: string | null
        }
        ComputedFields: never
        Insert: {
          a: string
          accepted?: boolean
          b: string
          block_a?: boolean
          block_b?: boolean
          changed?: string
          chapter?: string | null
          expires?: string | null
          friends_since?: string | null
          host?: string | null
          page_a?: number | null
          page_b?: number | null
          ping_a?: string | null
          ping_b?: string | null
          proposal?: string | null
          requested?: string | null
          room?: string | null
          show_a?: boolean
          show_b?: boolean
          thread?: string | null
          together_since?: string | null
        }
        Update: {
          a?: string
          accepted?: boolean
          b?: string
          block_a?: boolean
          block_b?: boolean
          changed?: string
          chapter?: string | null
          expires?: string | null
          friends_since?: string | null
          host?: string | null
          page_a?: number | null
          page_b?: number | null
          ping_a?: string | null
          ping_b?: string | null
          proposal?: string | null
          requested?: string | null
          room?: string | null
          show_a?: boolean
          show_b?: boolean
          thread?: string | null
          together_since?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "peer_links_chapter_fkey"
            columns: ["chapter"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      peer_messages: {
        Row: {
          body: string
          id: string
          recipient: string
          seen: boolean
          sender: string
          sent_at: string
          seq: number
          thread: string
        }
        ComputedFields: never
        Insert: {
          body: string
          id?: string
          recipient: string
          seen?: boolean
          sender: string
          sent_at?: string
          seq?: never
          thread: string
        }
        Update: {
          body?: string
          id?: string
          recipient?: string
          seen?: boolean
          sender?: string
          sent_at?: string
          seq?: never
          thread?: string
        }
        Relationships: []
      }
      peer_reports: {
        Row: {
          body: string
          id: string
          reported_at: string
          reporter: string
          reviewed_at: string | null
          reviewed_by: string | null
          sender: string
        }
        ComputedFields: never
        Insert: {
          body: string
          id: string
          reported_at?: string
          reporter: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender: string
        }
        Update: {
          body?: string
          id?: string
          reported_at?: string
          reporter?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender?: string
        }
        Relationships: []
      }
      premium_benefit_versions: {
        Row: {
          effective_at: string
          eternal_choices: number
          eternal_coins: number
          id: number
          sunshine_choices: number
          sunshine_coins: number
        }
        ComputedFields: never
        Insert: {
          effective_at: string
          eternal_choices: number
          eternal_coins: number
          id?: never
          sunshine_choices: number
          sunshine_coins: number
        }
        Update: {
          effective_at?: string
          eternal_choices?: number
          eternal_coins?: number
          id?: never
          sunshine_choices?: number
          sunshine_coins?: number
        }
        Relationships: []
      }
      premium_catalog: {
        Row: {
          active: boolean
          cosmetic_id: string
          required_plan: Database["public"]["Enums"]["plan_tier"]
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cosmetic_id: string
          required_plan: Database["public"]["Enums"]["plan_tier"]
          sort?: number
        }
        Update: {
          active?: boolean
          cosmetic_id?: string
          required_plan?: Database["public"]["Enums"]["plan_tier"]
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "premium_catalog_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: true
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_cosmetic_claims: {
        Row: {
          cosmetic_id: string
          created_at: string
          cycle_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_id: string
          created_at?: string
          cycle_id: string
          id?: string
          user_id: string
        }
        Update: {
          cosmetic_id?: string
          created_at?: string
          cycle_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_cosmetic_claims_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_cosmetic_claims_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "premium_cycles"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_cycles: {
        Row: {
          activation_credit: number
          activation_credit_ref: string | null
          choices: number
          coins: number
          coins_claimed_at: string | null
          created_at: string
          cycle_month: string
          ends_at: string
          id: string
          plan: Database["public"]["Enums"]["plan_tier"]
          starts_at: string
          subscription_id: string
          user_id: string
          premium_cycle_available: boolean | null
        }
        ComputedFields: "premium_cycle_available"
        Insert: {
          activation_credit?: number
          activation_credit_ref?: string | null
          choices: number
          coins: number
          coins_claimed_at?: string | null
          created_at?: string
          cycle_month: string
          ends_at: string
          id: string
          plan: Database["public"]["Enums"]["plan_tier"]
          starts_at: string
          subscription_id: string
          user_id: string
        }
        Update: {
          activation_credit?: number
          activation_credit_ref?: string | null
          choices?: number
          coins?: number
          coins_claimed_at?: string | null
          created_at?: string
          cycle_month?: string
          ends_at?: string
          id?: string
          plan?: Database["public"]["Enums"]["plan_tier"]
          starts_at?: string
          subscription_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_cycles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "premium_cycles_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_loyalty: {
        Row: {
          cosmetic_id: string
          months: number
          title: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_id: string
          months: number
          title: string
        }
        Update: {
          cosmetic_id?: string
          months?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "premium_loyalty_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: true
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      premium_preferences: {
        Row: {
          member_emblem: string
          member_frame: string
          member_nick: string
          skin_id: string | null
          theme_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          member_emblem?: string
          member_frame?: string
          member_nick?: string
          skin_id?: string | null
          theme_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          member_emblem?: string
          member_frame?: string
          member_nick?: string
          skin_id?: string | null
          theme_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      premium_presets: {
        Row: {
          cosmetic_ids: string[]
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cosmetic_ids?: string[]
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cosmetic_ids?: string[]
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      premium_settings: {
        Row: {
          enabled: boolean
          eternal_choices: number
          eternal_coins: number
          id: number
          sunshine_choices: number
          sunshine_coins: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          eternal_choices?: number
          eternal_coins?: number
          id: number
          sunshine_choices?: number
          sunshine_coins?: number
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          eternal_choices?: number
          eternal_coins?: number
          id?: number
          sunshine_choices?: number
          sunshine_coins?: number
          updated_at?: string
        }
        Relationships: []
      }
      profile_presence: {
        Row: {
          favorite: string | null
          melody: string
          palette: string
          spotlight: string | null
          styles: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          favorite?: string | null
          melody?: string
          palette?: string
          spotlight?: string | null
          styles?: string[]
          user_id: string
        }
        Update: {
          favorite?: string | null
          melody?: string
          palette?: string
          spotlight?: string | null
          styles?: string[]
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          achievement_animations: boolean
          avatar_path: string | null
          avatar_url: string | null
          banner_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          gif_banner_equipped: boolean
          gif_banner_path: string | null
          id: string
          level: number
          plan: Database["public"]["Enums"]["plan_tier"]
          updated_at: string
          username: string
          xp: number
        }
        ComputedFields: never
        Insert: {
          achievement_animations?: boolean
          avatar_path?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          gif_banner_equipped?: boolean
          gif_banner_path?: string | null
          id: string
          level?: number
          plan?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          username: string
          xp?: number
        }
        Update: {
          achievement_animations?: boolean
          avatar_path?: string | null
          avatar_url?: string | null
          banner_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          gif_banner_equipped?: boolean
          gif_banner_path?: string | null
          id?: string
          level?: number
          plan?: Database["public"]["Enums"]["plan_tier"]
          updated_at?: string
          username?: string
          xp?: number
        }
        Relationships: []
      }
      pulse_revision: {
        Row: {
          changed: string
          id: number
        }
        ComputedFields: never
        Insert: {
          changed: string
          id: number
        }
        Update: {
          changed?: string
          id?: number
        }
        Relationships: []
      }
      radar_watch_preferences: {
        Row: {
          enabled: boolean
          manga_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          manga_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          manga_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "radar_watch_preferences_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radar_watch_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_awakenings: {
        Row: {
          accepted_at: string
          achievement_id: string
          active: boolean
          branch: string
          chapters: number
          mastery: number
          user_id: string
          works: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          achievement_id: string
          active?: boolean
          branch?: string
          chapters?: number
          mastery?: number
          user_id: string
          works?: number
        }
        Update: {
          accepted_at?: string
          achievement_id?: string
          active?: boolean
          branch?: string
          chapters?: number
          mastery?: number
          user_id?: string
          works?: number
        }
        Relationships: [
          {
            foreignKeyName: "reader_awakenings_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_signals: {
        Row: {
          chapter: string | null
          kind: string
          page_no: number | null
          person: string
          seen: string
        }
        ComputedFields: never
        Insert: {
          chapter?: string | null
          kind: string
          page_no?: number | null
          person: string
          seen?: string
        }
        Update: {
          chapter?: string | null
          kind?: string
          page_no?: number | null
          person?: string
          seen?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_signals_chapter_fkey"
            columns: ["chapter"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_titles: {
        Row: {
          created_at: string
          description: string
          id: string
          level_min: number
          name: string
          rarity: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          level_min: number
          name: string
          rarity: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          level_min?: number
          name?: string
          rarity?: string
        }
        Relationships: []
      }
      reading_history: {
        Row: {
          chapter_id: string
          manga_id: string
          page_anchor: string | null
          page_offset: number | null
          progress: number
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chapter_id: string
          manga_id: string
          page_anchor?: string | null
          page_offset?: number | null
          progress?: number
          read_at?: string
          user_id: string
        }
        Update: {
          chapter_id?: string
          manga_id?: string
          page_anchor?: string | null
          page_offset?: number | null
          progress?: number
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_history_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reading_history_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_feedback: {
        Row: {
          created_at: string
          feedback: string
          id: string
          manga_id: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          feedback: string
          id?: string
          manga_id: string
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          feedback?: string
          id?: string
          manga_id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendation_feedback_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendation_preferences: {
        Row: {
          genre_slugs: string[]
          reference_manga_ids: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          genre_slugs?: string[]
          reference_manga_ids?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          genre_slugs?: string[]
          reference_manga_ids?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rpg_players: {
        Row: {
          boss: string | null
          daily: string | null
          honor: string
          player: string
          role_name: string
          secret: boolean
          skills: string[]
          stars: number
          weekly: string | null
        }
        ComputedFields: never
        Insert: {
          boss?: string | null
          daily?: string | null
          honor?: string
          player: string
          role_name: string
          secret?: boolean
          skills?: string[]
          stars?: number
          weekly?: string | null
        }
        Update: {
          boss?: string | null
          daily?: string | null
          honor?: string
          player?: string
          role_name?: string
          secret?: boolean
          skills?: string[]
          stars?: number
          weekly?: string | null
        }
        Relationships: []
      }
      rpg_raids: {
        Row: {
          attacker: string
          damage: number
          defender: string
          player: string
          week: string
        }
        ComputedFields: never
        Insert: {
          attacker: string
          damage: number
          defender: string
          player: string
          week: string
        }
        Update: {
          attacker?: string
          damage?: number
          defender?: string
          player?: string
          week?: string
        }
        Relationships: []
      }
      rupture_live: {
        Row: {
          encounter: number
          ends_at: string
          fighters: number
          hp: number
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          encounter: number
          ends_at: string
          fighters: number
          hp: number
          singleton?: boolean
        }
        Update: {
          encounter?: number
          ends_at?: string
          fighters?: number
          hp?: number
          singleton?: boolean
        }
        Relationships: []
      }
      scan_requests: {
        Row: {
          community_url: string | null
          contact: string
          created_at: string
          id: string
          message: string
          scan_name: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_url?: string | null
          contact: string
          created_at?: string
          id?: string
          message: string
          scan_name: string
          status?: string
          user_id: string
        }
        Update: {
          community_url?: string | null
          contact?: string
          created_at?: string
          id?: string
          message?: string
          scan_name?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      scans: {
        Row: {
          approved: boolean
          banner_url: string | null
          community_url: string | null
          created_at: string
          description: string | null
          id: string
          logo_url: string | null
          name: string
          owner_id: string | null
          slug: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          banner_url?: string | null
          community_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name: string
          owner_id?: string | null
          slug: string
        }
        Update: {
          approved?: boolean
          banner_url?: string | null
          community_url?: string | null
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          owner_id?: string | null
          slug?: string
        }
        Relationships: []
      }
      secret_discoveries: {
        Row: {
          discovered_at: string
          key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          discovered_at?: string
          key: string
          user_id: string
        }
        Update: {
          discovered_at?: string
          key?: string
          user_id?: string
        }
        Relationships: []
      }
      site_event_themes: {
        Row: {
          accent_color: string
          animations_enabled: boolean
          announcement_text: string
          background_color: string
          banner_url: string | null
          brand_name: string | null
          brand_tagline: string
          created_at: string
          created_by: string | null
          decoration: string
          description: string
          effects_intensity: number
          ends_at: string | null
          event_type: string
          id: string
          name: string
          primary_color: string
          priority: number
          secondary_color: string
          starts_at: string | null
          status: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          animations_enabled?: boolean
          announcement_text?: string
          background_color?: string
          banner_url?: string | null
          brand_name?: string | null
          brand_tagline?: string
          created_at?: string
          created_by?: string | null
          decoration?: string
          description?: string
          effects_intensity?: number
          ends_at?: string | null
          event_type?: string
          id?: string
          name: string
          primary_color?: string
          priority?: number
          secondary_color?: string
          starts_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          accent_color?: string
          animations_enabled?: boolean
          announcement_text?: string
          background_color?: string
          banner_url?: string | null
          brand_name?: string | null
          brand_tagline?: string
          created_at?: string
          created_by?: string | null
          decoration?: string
          description?: string
          effects_intensity?: number
          ends_at?: string | null
          event_type?: string
          id?: string
          name?: string
          primary_color?: string
          priority?: number
          secondary_color?: string
          starts_at?: string | null
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          billing_interval: string
          features: NonNullable<Json>
          id: Database["public"]["Enums"]["plan_tier"]
          name: string
          perks: string[]
          price_cents: number | null
          price_label: string
          sort: number
          tagline: string
        }
        ComputedFields: never
        Insert: {
          billing_interval?: string
          features?: NonNullable<Json>
          id: Database["public"]["Enums"]["plan_tier"]
          name: string
          perks?: string[]
          price_cents?: number | null
          price_label: string
          sort?: number
          tagline: string
        }
        Update: {
          billing_interval?: string
          features?: NonNullable<Json>
          id?: Database["public"]["Enums"]["plan_tier"]
          name?: string
          perks?: string[]
          price_cents?: number | null
          price_label?: string
          sort?: number
          tagline?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          billing_type: string | null
          cancel_at_period_end: boolean
          canceled_at: string | null
          contract_price_cents: number | null
          created_at: string
          current_period_end: string | null
          ends_at: string | null
          external_customer_id: string | null
          external_id: string | null
          id: string
          next_due_date: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          provider: string
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_type?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          contract_price_cents?: number | null
          created_at?: string
          current_period_end?: string | null
          ends_at?: string | null
          external_customer_id?: string | null
          external_id?: string | null
          id?: string
          next_due_date?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          provider?: string
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_type?: string | null
          cancel_at_period_end?: boolean
          canceled_at?: string | null
          contract_price_cents?: number | null
          created_at?: string
          current_period_end?: string | null
          ends_at?: string | null
          external_customer_id?: string | null
          external_id?: string | null
          id?: string
          next_due_date?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          provider?: string
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      supporter_levels: {
        Row: {
          active: boolean
          color: string
          description: string
          icon: string
          id: string
          minimum_cents: number
          name: string
          slug: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          color?: string
          description?: string
          icon?: string
          id?: string
          minimum_cents: number
          name: string
          slug: string
          sort?: number
        }
        Update: {
          active?: boolean
          color?: string
          description?: string
          icon?: string
          id?: string
          minimum_cents?: number
          name?: string
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      supporter_manual_grants: {
        Row: {
          granted_at: string
          granted_by: string
          level_slug: string
          reason: string
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by: string
          level_slug: string
          reason: string
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string
          level_slug?: string
          reason?: string
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supporter_manual_grants_level_slug_fkey"
            columns: ["level_slug"]
            isOneToOne: false
            referencedRelation: "supporter_levels"
            referencedColumns: ["slug"]
          },
        ]
      }
      supporter_preferences: {
        Row: {
          show_on_hall: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          show_on_hall?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          show_on_hall?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      upload_totals: {
        Row: {
          day: string
          files: number | null
          original: number | null
          stored: number | null
        }
        ComputedFields: never
        Insert: {
          day: string
          files?: number | null
          original?: number | null
          stored?: number | null
        }
        Update: {
          day?: string
          files?: number | null
          original?: number | null
          stored?: number | null
        }
        Relationships: []
      }
      user_achievement_titles: {
        Row: {
          achievement_id: string
          earned_at: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          earned_at?: string
          title: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          earned_at?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievement_titles_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          featured: boolean
          granted_by: string | null
          source: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          featured?: boolean
          granted_by?: string | null
          source?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          featured?: boolean
          granted_by?: string | null
          source?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_cosmetics: {
        Row: {
          acquired_at: string
          cosmetic_id: string
          edition_no: number | null
          equipped: boolean
          frame_tuning: Json | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acquired_at?: string
          cosmetic_id: string
          edition_no?: number | null
          equipped?: boolean
          frame_tuning?: Json | null
          source?: string
          user_id: string
        }
        Update: {
          acquired_at?: string
          cosmetic_id?: string
          edition_no?: number | null
          equipped?: boolean
          frame_tuning?: Json | null
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_cosmetics_cosmetic_id_fkey"
            columns: ["cosmetic_id"]
            isOneToOne: false
            referencedRelation: "cosmetics"
            referencedColumns: ["id"]
          },
        ]
      }
      user_factions: {
        Row: {
          contribution_points: number
          faction_slug: string
          guild_role: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contribution_points?: number
          faction_slug: string
          guild_role?: string
          joined_at?: string
          user_id: string
        }
        Update: {
          contribution_points?: number
          faction_slug?: string
          guild_role?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_factions_faction_slug_fkey"
            columns: ["faction_slug"]
            isOneToOne: false
            referencedRelation: "factions"
            referencedColumns: ["slug"]
          },
        ]
      }
      user_loot_crates: {
        Row: {
          crate_type_id: string
          created_at: string
          event_step: number | null
          id: string
          purchase_request_id: string | null
          source: string
          source_chapter_id: string | null
          source_event_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          crate_type_id: string
          created_at?: string
          event_step?: number | null
          id?: string
          purchase_request_id?: string | null
          source: string
          source_chapter_id?: string | null
          source_event_id?: string | null
          user_id: string
        }
        Update: {
          crate_type_id?: string
          created_at?: string
          event_step?: number | null
          id?: string
          purchase_request_id?: string | null
          source?: string
          source_chapter_id?: string | null
          source_event_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_loot_crates_crate_type_id_fkey"
            columns: ["crate_type_id"]
            isOneToOne: false
            referencedRelation: "loot_crate_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_loot_crates_source_chapter_id_fkey"
            columns: ["source_chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      work_votes: {
        Row: {
          manga_id: string
          stars: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          manga_id: string
          stars: number
          user_id: string
        }
        Update: {
          manga_id?: string
          stars?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_votes_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
      xp_history: {
        Row: {
          actor_id: string | null
          amount: number
          balance_after: number
          created_at: string
          id: string
          reason: string | null
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          amount: number
          balance_after: number
          created_at?: string
          id?: string
          reason?: string | null
          source: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          amount?: number
          balance_after?: number
          created_at?: string
          id?: string
          reason?: string | null
          source?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      feed_post_stats: {
        Row: {
          category: string | null
          comment_count: number | null
          created_at: string | null
          manga_id: string | null
          post_id: string | null
          reaction_count: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "feed_posts_manga_id_fkey"
            columns: ["manga_id"]
            isOneToOne: false
            referencedRelation: "manga"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      accept_reading_drop: { Args: { p_id: string }; Returns: boolean }
      achievement_goal: {
        Args: { p_goal: number; p_metric: string }
        Returns: number
      }
      achievement_metric: {
        Args: { p_metric: string; p_param: string; p_user: string }
        Returns: number
      }
      add_xp: { Args: { p_amount: number }; Returns: undefined }
      admin_achievement_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          achievement_id: string
          owners: number
        }[]
      }
      admin_adjust_coins: {
        Args: { p_amount: number; p_reason: string; p_user: string }
        Returns: number
      }
      admin_anomaly: {
        Args: { p_action?: string; p_value?: string }
        Returns: Json
      }
      admin_cosmetic_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          cosmetic_id: string
          equipped: number
          owners: number
        }[]
      }
      admin_database_health: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_delete_cosmetic: {
        Args: { p_cosmetic: string }
        Returns: undefined
      }
      admin_grant_achievement: {
        Args: { p_ach: string; p_reason: string; p_user: string }
        Returns: boolean
      }
      admin_grant_cosmetic: {
        Args: { p_cosmetic: string; p_grant: boolean; p_user: string }
        Returns: undefined
      }
      admin_grant_xp: {
        Args: { p_amount: number; p_reason: string; p_user: string }
        Returns: number
      }
      admin_issue_loot_crate: {
        Args: { p_crate: string; p_reason: string; p_user: string }
        Returns: string
      }
      admin_list_manual_supporters: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          granted_at: string
          granted_by: string
          level_name: string
          level_slug: string
          reason: string
          user_id: string
          username: string
        }[]
      }
      admin_list_users: {
        Args: {
          p_plan?: Database["public"]["Enums"]["plan_tier"]
          p_search?: string
        }
        Returns: {
          admin_since: string
          avatar_path: string
          avatar_url: string
          display_name: string
          email: string
          id: string
          is_admin: boolean
          is_owner: boolean
          level: number
          plan: Database["public"]["Enums"]["plan_tier"]
          username: string
          xp: number
        }[]
      }
      admin_live_updates: { Args: { p_build: number }; Returns: Json }
      admin_moderate_comment: {
        Args: { p_action: string; p_comment: string }
        Returns: undefined
      }
      admin_operations: { Args: { p_live?: boolean }; Returns: Json }
      admin_premium_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_publish_draft: {
        Args: { p_chapter: string; p_urls: string[]; p_work: string }
        Returns: undefined
      }
      admin_record_event: {
        Args: {
          p_name: string
          p_rewards: number
          p_slug: string
          p_user: string
          p_won: boolean
        }
        Returns: undefined
      }
      admin_revoke_achievement: {
        Args: { p_ach: string; p_reason: string; p_user: string }
        Returns: boolean
      }
      admin_save_achievement: {
        Args: {
          p_active: boolean
          p_category: string
          p_coin_reward: number
          p_cosmetic_reward_id: string
          p_description: string
          p_extra_reward: string
          p_goal: number
          p_hint: string
          p_icon: string
          p_id: string
          p_is_secret: boolean
          p_metric: string
          p_metric_param: string
          p_name: string
          p_rarity: string
          p_slug: string
          p_title_reward: string
          p_unlock_text: string
          p_xp_reward: number
        }
        Returns: string
      }
      admin_save_loot_crate: {
        Args: {
          p_active: boolean
          p_coin_price: number
          p_description: string
          p_drop_weight: number
          p_id: string
          p_in_shop: boolean
          p_name: string
          p_rarity: string
          p_slug: string
          p_sort_order: number
        }
        Returns: string
      }
      admin_save_loot_reward: {
        Args: {
          p_active: boolean
          p_coin_amount: number
          p_cosmetic_id: string
          p_crate_type_id: string
          p_id: string
          p_reward_type: string
          p_weight: number
        }
        Returns: string
      }
      admin_save_loot_settings: {
        Args: {
          p_daily_limit: number
          p_drop_chance: number
          p_duplicate_coins: number
          p_enabled: boolean
        }
        Returns: undefined
      }
      admin_save_premium_catalog: {
        Args: {
          p_active: boolean
          p_cosmetic: string
          p_plan: Database["public"]["Enums"]["plan_tier"]
          p_sort: number
        }
        Returns: undefined
      }
      admin_save_premium_settings: {
        Args: {
          p_enabled: boolean
          p_eternal_choices: number
          p_eternal_coins: number
          p_sunshine_choices: number
          p_sunshine_coins: number
        }
        Returns: undefined
      }
      admin_set_chapter_pages: {
        Args: { p_chapter: string; p_urls: string[] }
        Returns: undefined
      }
      admin_set_comment_ban: {
        Args: { p_banned: boolean; p_reason?: string; p_user: string }
        Returns: undefined
      }
      admin_set_manual_supporter: {
        Args: { p_level_slug: string; p_reason: string; p_user: string }
        Returns: undefined
      }
      admin_set_plan: {
        Args: {
          p_plan: Database["public"]["Enums"]["plan_tier"]
          p_user: string
        }
        Returns: undefined
      }
      admin_shop_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          coins: number
          cosmetic_id: string
          purchases: number
        }[]
      }
      apply_aura_outfit: {
        Args: { p_expected: string[]; p_items: string[]; p_tuning: Json }
        Returns: undefined
      }
      apply_styled_outfit: {
        Args: {
          p_expected: string[]
          p_frame: string
          p_items: string[]
          p_tuning: Json
        }
        Returns: undefined
      }
      apply_verified_asaas_payment: {
        Args: { p_event_id: string; p_payment: Json; p_subscription: string }
        Returns: string
      }
      apply_verified_donation: {
        Args: { p_event_id: string; p_payment: Json }
        Returns: string
      }
      ask_divine_aid: {
        Args: { p_encounter: number; p_hit: number }
        Returns: number
      }
      atelier_sets: {
        Args: Record<PropertyKey, never>
        Returns: {
          accent: string
          kinds: string[]
          name: string
          slug: string
        }[]
      }
      aura_milestones: { Args: Record<PropertyKey, never>; Returns: number[] }
      accept_creator_spear: { Args: { p_encounter: number }; Returns: Json }
      awaken_supreme: { Args: Record<PropertyKey, never>; Returns: Json }
      awakening_codes: { Args: Record<PropertyKey, never>; Returns: string[] }
      award_achievement: {
        Args: {
          p_ach: string
          p_actor: string
          p_source: string
          p_user: string
        }
        Returns: boolean
      }
      award_faction_mission: {
        Args: {
          p_faction_slug: string
          p_mission_key: string
          p_period_start: string
          p_season: string
          p_user: string
        }
        Returns: boolean
      }
      ball_action: {
        Args: { key_id?: string; op: string; payload?: Json }
        Returns: Json
      }
      ball_metrics: { Args: { first_day: string; who: string }; Returns: Json }
      ball_view: { Args: { page_no?: number; section?: string }; Returns: Json }
      buy_cosmetic: { Args: { p_cosmetic: string }; Returns: number }
      buy_cosmetic_quoted: {
        Args: { p_cosmetic: string; p_expected_price: number }
        Returns: number
      }
      buy_eternalgold_quoted: {
        Args: { p_cosmetic: string; p_expected_price: number }
        Returns: number
      }
      buy_loot_crate: {
        Args: { p_crate: string; p_request: string }
        Returns: string
      }
      check_achievements: { Args: Record<PropertyKey, never>; Returns: number }
      check_aura_outfit: {
        Args: { p_items: string[]; p_tuning: Json }
        Returns: undefined
      }
      choose_faction: { Args: { p_faction_slug: string }; Returns: boolean }
      claim_clube_eterno_3: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      claim_season_reward: {
        Args: { p_reward: string; p_season: number }
        Returns: number
      }
      class_badges: {
        Args: { p_users: string[] }
        Returns: {
          branch: string
          code: string
          mastery: number
          person: string
        }[]
      }
      class_progress: {
        Args: { p_branch?: string; p_code?: string }
        Returns: {
          books: number
          branch: string
          chapters: number
          code: string
          mastery: number
          pages: number
          skill: number
          used: number
          works: number
        }[]
      }
      class_read_bonus: { Args: { p_chapter: string }; Returns: Json }
      class_targets: {
        Args: { p_code: string }
        Returns: {
          books: number
          pages: number
          skill: number
        }[]
      }
      clube_eterno_3_available: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      coins_apply: {
        Args: {
          p_actor: string
          p_amount: number
          p_cosmetic: string
          p_reason: string
          p_ref: string
          p_source: string
          p_user: string
        }
        Returns: number
      }
      connect_identity: { Args: { address: string }; Returns: string }
      connect_scores: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_count: number
          owner_id: string
        }[]
      }
      cosmetic_available: {
        Args: {
          c: Omit<
            Database["public"]["Tables"]["cosmetics"]["Row"],
            Database["public"]["Tables"]["cosmetics"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      creator_hub: { Args: { op?: string; payload?: Json }; Returns: Json }
      daily_reading_leaders: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_path: string
          avatar_url: string
          chapters_read: number
          display_name: string
          frame: Json
          user_id: string
          username: string
        }[]
      }
      decline_interference: { Args: { p_id: string }; Returns: boolean }
      discover_secret: { Args: { p_key: string }; Returns: boolean }
      divine_marks: { Args: { p_users: string[] }; Returns: Json }
      divine_system: {
        Args: { n?: number; op?: string; work?: string }
        Returns: Json
      }
      dragon_sequence_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_days: number
          best_streak: number
          current_streak: number
          last_read_on: string
          read_today: boolean
          sequence_points: number
          week_read_days: string[]
        }[]
      }
      edit_aura_preset: {
        Args: {
          p_copy: boolean
          p_items?: string[]
          p_name: string
          p_old: string
          p_tuning?: Json
        }
        Returns: undefined
      }
      editorial_upload: {
        Args: { book: string; person: string }
        Returns: boolean
      }
      ensure_profile: { Args: { p_username?: string }; Returns: undefined }
      equip_cosmetic: { Args: { p_cosmetic: string }; Returns: undefined }
      equipped_frame_stage: { Args: { p_reader: string }; Returns: number }
      era_hub: { Args: { args?: Json; op: string }; Returns: Json }
      era_reply: { Args: { args: Json }; Returns: string }
      eternal_anomaly: { Args: { p_claim?: number }; Returns: Json }
      eternal_award_standings: {
        Args: { p_edition: string }
        Returns: {
          place: number
          points: number
          readers: number
          staff: number
          work_id: string
        }[]
      }
      eternal_awards: { Args: { p_work?: string }; Returns: Json }
      eternal_connect: { Args: { milestone?: number }; Returns: Json }
      eternal_launch: { Args: { action?: string }; Returns: Json }
      eternal_life: { Args: { args?: Json; op: string }; Returns: Json }
      eternal_pulse: { Args: { args?: Json; op: string }; Returns: Json }
      eternal_system: {
        Args: { p_activate?: string }
        Returns: {
          accepted: boolean
          code: string
          equipped: boolean
        }[]
      }
      eternal_year_story: { Args: { p_year?: number }; Returns: Json }
      evaluate_achievements: {
        Args: { p_categories: string[]; p_user: string }
        Returns: number
      }
      expire_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      faction_mission_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          cadence: string
          completed: boolean
          current_progress: number
          mission_description: string
          mission_key: string
          mission_title: string
          my_faction_name: string
          my_faction_slug: string
          my_season_points: number
          reward_points: number
          season_description: string
          season_end_at: string
          season_id: string
          season_name: string
          season_start_at: string
          target_count: number
        }[]
      }
      faction_my_season_rank: {
        Args: Record<PropertyKey, never>
        Returns: {
          chapters_read: number
          contribution_points: number
          faction_member_count: number
          faction_rank: number
          faction_slug: string
          season_id: string
        }[]
      }
      faction_roster_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          faction_slug: string
          member_count: number
          total_points: number
        }[]
      }
      faction_season_member_counts: {
        Args: { p_season_id: string }
        Returns: {
          faction_slug: string
          member_count: number
        }[]
      }
      faction_top_members: {
        Args: { p_faction_slug: string; p_limit?: number }
        Returns: {
          avatar_path: string
          avatar_url: string
          contribution_points: number
          display_name: string
          faction_slug: string
          joined_at: string
          level: number
          user_id: string
          username: string
        }[]
      }
      frame_atelier_base: { Args: Record<PropertyKey, never>; Returns: Json }
      frame_popularity: {
        Args: Record<PropertyKey, never>
        Returns: {
          cosmetic_id: string
          owners: number
        }[]
      }
      frame_rank: {
        Args: { p_reader: string; p_slug: string }
        Returns: number
      }
      get_event_chest: { Args: Record<PropertyKey, never>; Returns: Json }
      get_season_pass: { Args: Record<PropertyKey, never>; Returns: Json }
      google_login_state: { Args: Record<PropertyKey, never>; Returns: string }
      grant_chapter_loot_drop: {
        Args: { p_chapter: string; p_user: string }
        Returns: string
      }
      guild_action: {
        Args: { p_action: string; p_data?: Json; p_slug: string }
        Returns: string
      }
      guild_badges: {
        Args: { p_users: string[] }
        Returns: {
          color: string
          emblem: string
          guild_style: Json
          lvl: number
          person: string
          role_name: string
          tag: string
        }[]
      }
      guild_center: { Args: Record<PropertyKey, never>; Returns: Json }
      guild_design: {
        Args: { p_action: string; p_data?: Json; p_slug: string }
        Returns: string
      }
      guild_enroll_internal: {
        Args: { p_faction_slug: string }
        Returns: boolean
      }
      guild_limit: { Args: { xp: number }; Returns: number }
      guild_war: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_opponent: string
          name: string
          opponent: string
          previous: number
          score: number
          slug: string
          territory: number
        }[]
      }
      hall_of_fame: {
        Args: { p_limit?: number }
        Returns: {
          avatar_path: string
          avatar_url: string
          display_name: string
          donation_count: number
          level_color: string
          level_icon: string
          level_name: string
          level_slug: string
          rank_position: number
          recognition_source: string
          user_id: string
          username: string
        }[]
      }
      has_active_subscription: {
        Args: {
          p_plan: Database["public"]["Enums"]["plan_tier"]
          p_user: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      home_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      home_share: { Args: { enabled: boolean }; Returns: boolean }
      hunter_marks: { Args: { p_users: string[] }; Returns: Json }
      hunters_hub: {
        Args: { p_action?: string; p_code?: string }
        Returns: Json
      }
      immortal_talent_board: {
        Args: { p_claim?: boolean; p_ranks?: number[] }
        Returns: Json
      }
      library_snapshot: { Args: Record<PropertyKey, never>; Returns: Json }
      life_voice: { Args: { args: Json }; Returns: string }
      living_system: { Args: { arg?: string; op?: string }; Returns: Json }
      manhwa_frame: {
        Args: { p_claim?: boolean; p_manga: string }
        Returns: Json
      }
      member_style_allowed: {
        Args: { choice: string; tier: string }
        Returns: boolean
      }
      my_achievement_reward_totals: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_coins: number
          total_xp: number
        }[]
      }
      my_achievements: {
        Args: Record<PropertyKey, never>
        Returns: {
          category: string
          coin_reward: number
          cosmetic_name: string
          description: string
          extra_reward: string
          featured: boolean
          goal: number
          hint: string
          icon: string
          id: string
          is_secret: boolean
          name: string
          owners: number
          owners_pct: number
          progress: number
          rarity: string
          slug: string
          title_reward: string
          unlock_text: string
          unlocked_at: string
          xp_reward: number
        }[]
      }
      my_frame_atelier: { Args: Record<PropertyKey, never>; Returns: Json }
      nominate_eternal_work: {
        Args: { p_edition: string; p_work: string }
        Returns: undefined
      }
      open_loot_crate: { Args: { p_crate: string }; Returns: Json }
      owner_activate_site_event_theme: {
        Args: { p_theme: string }
        Returns: undefined
      }
      owner_add_admin: { Args: { p_user: string }; Returns: undefined }
      owner_remove_admin: { Args: { p_user: string }; Returns: undefined }
      peer_action: {
        Args: { p_data?: Json; p_kind: string; p_peer: string }
        Returns: string
      }
      peer_chat: { Args: { p_before?: string; p_peer: string }; Returns: Json }
      peer_couple: { Args: { p_user: string }; Returns: Json }
      peer_inbox: { Args: Record<PropertyKey, never>; Returns: Json }
      peer_moderation: { Args: { p_review?: string }; Returns: Json }
      peer_position: {
        Args: { p_chapter: string; p_page: number; p_room: string }
        Returns: Json
      }
      premium_access: { Args: Record<PropertyKey, never>; Returns: Json }
      premium_access_for: { Args: { p_user: string }; Returns: Json }
      premium_appearance: { Args: Record<PropertyKey, never>; Returns: Json }
      premium_apply_preset: { Args: { p_preset: string }; Returns: undefined }
      premium_availability: { Args: Record<PropertyKey, never>; Returns: Json }
      premium_claim_coins: { Args: { p_cycle: string }; Returns: Json }
      premium_claim_cosmetic: {
        Args: { p_cosmetic: string; p_cycle: string }
        Returns: Json
      }
      premium_cycle_available: {
        Args: {
          p_cycle: Omit<
            Database["public"]["Tables"]["premium_cycles"]["Row"],
            Database["public"]["Tables"]["premium_cycles"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      premium_delete_preset: { Args: { p_preset: string }; Returns: undefined }
      premium_hub: { Args: Record<PropertyKey, never>; Returns: Json }
      premium_identity_base: {
        Args: { p_ids: string[] }
        Returns: {
          loyalty_months: number
          loyalty_name: string
          plan: string
          user_id: string
        }[]
      }
      premium_public_identity: {
        Args: { p_ids: string[] }
        Returns: {
          loyalty_months: number
          loyalty_name: string
          member_emblem: string
          member_frame: string
          member_nick: string
          plan: string
          user_id: string
        }[]
      }
      premium_save_preferences: {
        Args: { p_skin: string; p_theme: string }
        Returns: undefined
      }
      premium_save_preset: { Args: { p_name: string }; Returns: string }
      premium_sync_user: { Args: { p_user: string }; Returns: undefined }
      premium_verified_payments: {
        Args: { p_user: string }
        Returns: {
          due_date: string
          ends_at: string
          paid_at: string
          payment_id: string
          plan: Database["public"]["Enums"]["plan_tier"]
          starts_at: string
          subscription_id: string
          verified_at: string
        }[]
      }
      profile_achievements: {
        Args: { p_user: string }
        Returns: {
          featured: boolean
          icon: string
          id: string
          name: string
          owners_pct: number
          rarity: string
          unlocked_at: string
        }[]
      }
      profile_faction: {
        Args: { p_user: string }
        Returns: {
          accent_color: string
          contribution_points: number
          emblem: string
          faction_name: string
          faction_slug: string
        }[]
      }
      profile_presence_by_id: {
        Args: { p_user: string }
        Returns: {
          favorite: string
          melody: string
          palette: string
          spotlight: string
          styles: string[]
        }[]
      }
      profile_public_stats: {
        Args: { p_user: string }
        Returns: {
          achievements_count: number
          best_streak: number
          chapters_read: number
          current_streak: number
          week_chapters: number
          weekly_activity: Json
          works_read: number
        }[]
      }
      public_profile_by_username: {
        Args: { p_username: string }
        Returns: {
          avatar_path: string
          avatar_url: string
          banner_url: string
          bio: string
          created_at: string
          display_name: string
          gif_banner_equipped: boolean
          gif_banner_path: string
          id: string
          level: number
          plan: Database["public"]["Enums"]["plan_tier"]
          username: string
          xp: number
        }[]
      }
      public_profile_favorites: { Args: { p_user: string }; Returns: Json }
      public_profiles_by_ids: {
        Args: { p_ids: string[] }
        Returns: {
          avatar_path: string
          avatar_url: string
          display_name: string
          id: string
          level: number
          username: string
        }[]
      }
      publication_desk: { Args: { args?: Json; op?: string }; Returns: Json }
      pulse_delivery: { Args: { args?: Json; op: string }; Returns: Json }
      radar_snapshot: {
        Args: {
          p_day?: string
          p_followed?: boolean
          p_month: string
          p_offset?: number
          p_unread?: boolean
        }
        Returns: Json
      }
      radar_sync_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      reader_signal: {
        Args: { p_chapter?: string; p_kind: string; p_page?: number }
        Returns: undefined
      }
      reader_title: {
        Args: { p_level: number }
        Returns: {
          created_at: string
          description: string
          id: string
          level_min: number
          name: string
          rarity: string
        }
        SetofOptions: {
          from: "*"
          to: "reader_titles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reading_leaderboard: {
        Args: { p_limit?: number }
        Returns: {
          avatar_path: string
          avatar_url: string
          chapters_read: number
          display_name: string
          level: number
          user_id: string
          username: string
          xp: number
        }[]
      }
      reading_streak: {
        Args: { p_user: string }
        Returns: {
          best_streak: number
          current_streak: number
        }[]
      }
      record_chapter_open: { Args: { p_chapter: string }; Returns: boolean }
      record_chapter_read: { Args: { p_chapter: string }; Returns: boolean }
      record_chapter_read_result: { Args: { p_chapter: string }; Returns: Json }
      record_chapter_read_with_rewards: {
        Args: { p_chapter: string }
        Returns: Json
      }
      record_upload: {
        Args: { p_files: number; p_original: number; p_stored: number }
        Returns: undefined
      }
      redeem_invite_code: { Args: { p_code: string }; Returns: boolean }
      rpg_boss_bonus: {
        Args: { chapters: number; skills: string[] }
        Returns: number
      }
      rpg_card: { Args: { p_user: string }; Returns: Json }
      rpg_hub: { Args: { p_action?: string; p_code?: string }; Returns: Json }
      rupture_board: { Args: { p_event?: number }; Returns: Json }
      rupture_hero: {
        Args: { p_action?: string; p_code?: string; p_player?: string }
        Returns: Json
      }
      rupture_offline: {
        Args: { p_allow?: boolean; p_slug: string }
        Returns: boolean
      }
      save_cosmetic_outfit: {
        Args: { p_expected: string[]; p_items: string[] }
        Returns: undefined
      }
      save_member_signature: {
        Args: { p_emblem: string; p_frame: string; p_nick: string }
        Returns: undefined
      }
      set_featured_achievements: {
        Args: { p_ids: string[] }
        Returns: undefined
      }
      set_gif_banner: {
        Args: { p_equipped: boolean; p_path: string }
        Returns: undefined
      }
      start_faction_season: {
        Args: {
          p_description?: string
          p_duration_days?: number
          p_name: string
        }
        Returns: string
      }
      store_outfit_preset: {
        Args: { p_items: string[]; p_name: string; p_tuning: Json }
        Returns: undefined
      }
      sync_profile_plan: {
        Args: { p_user: string }
        Returns: Database["public"]["Enums"]["plan_tier"]
      }
      system_pacts: {
        Args: { p_patron?: number; p_slot?: number; p_work?: string }
        Returns: Json
      }
      system_v2_hub: {
        Args: { p_action?: string; p_code?: string; p_revision?: number }
        Returns: Json
      }
      tune_equipped_frame: {
        Args: { p_frame: string; p_tuning: Json }
        Returns: undefined
      }
      unequip_cosmetic: { Args: { p_cosmetic: string }; Returns: undefined }
      valid_frame_tuning: { Args: { t: Json }; Returns: boolean }
      validate_invite_code: { Args: { p_code: string }; Returns: boolean }
      work_rating: { Args: { p_stars?: number; p_work: string }; Returns: Json }
      write_admin_log: {
        Args: { p_action: string; p_details: Json; p_target: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "scan" | "user" | "owner"
      manga_status: "ongoing" | "completed" | "hiatus" | "cancelled"
      manga_type: "manhwa" | "manga" | "manhua" | "webtoon"
      plan_tier: "free" | "eternal" | "eternal_sunshine"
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
      app_role: ["admin", "moderator", "scan", "user", "owner"],
      manga_status: ["ongoing", "completed", "hiatus", "cancelled"],
      manga_type: ["manhwa", "manga", "manhua", "webtoon"],
      plan_tier: ["free", "eternal", "eternal_sunshine"],
    },
  },
} as const
