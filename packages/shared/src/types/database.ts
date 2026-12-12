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
      activations: {
        Row: {
          brand: string
          description: string | null
          ends_at: string
          event_id: string
          id: string
          image_url: string | null
          poi_id: string | null
          queue_level: string
          seller_id: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          brand: string
          description?: string | null
          ends_at: string
          event_id: string
          id?: string
          image_url?: string | null
          poi_id?: string | null
          queue_level?: string
          seller_id?: string | null
          starts_at: string
          title: string
        }
        Update: {
          brand?: string
          description?: string | null
          ends_at?: string
          event_id?: string
          id?: string
          image_url?: string | null
          poi_id?: string | null
          queue_level?: string
          seller_id?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "pois"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activations_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alerts: {
        Row: {
          audience: NonNullable<Json>
          author_id: string | null
          body: string
          created_at: string
          event_id: string
          id: string
          priority: string
          pushed_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: NonNullable<Json>
          author_id?: string | null
          body: string
          created_at?: string
          event_id: string
          id?: string
          priority?: string
          pushed_at?: string | null
          title: string
        }
        Update: {
          audience?: NonNullable<Json>
          author_id?: string | null
          body?: string
          created_at?: string
          event_id?: string
          id?: string
          priority?: string
          pushed_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      artists: {
        Row: {
          bio: string | null
          event_id: string
          genre: string | null
          id: string
          image_url: string | null
          name: string
          spotify_url: string | null
          youtube_url: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          event_id: string
          genre?: string | null
          id?: string
          image_url?: string | null
          name: string
          spotify_url?: string | null
          youtube_url?: string | null
        }
        Update: {
          bio?: string | null
          event_id?: string
          genre?: string | null
          id?: string
          image_url?: string | null
          name?: string
          spotify_url?: string | null
          youtube_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "artists_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      cleanup_assignments: {
        Row: {
          after_photo_path: string | null
          before_photo_path: string | null
          checklist_state: NonNullable<Json>
          cleanup_zone_id: string
          done_at: string | null
          event_id: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          after_photo_path?: string | null
          before_photo_path?: string | null
          checklist_state?: NonNullable<Json>
          cleanup_zone_id: string
          done_at?: string | null
          event_id: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          after_photo_path?: string | null
          before_photo_path?: string | null
          checklist_state?: NonNullable<Json>
          cleanup_zone_id?: string
          done_at?: string | null
          event_id?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cleanup_assignments_cleanup_zone_id_fkey"
            columns: ["cleanup_zone_id"]
            isOneToOne: false
            referencedRelation: "cleanup_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cleanup_assignments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cleanup_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cleanup_zones: {
        Row: {
          ai_plan: Json | null
          checklist: NonNullable<Json>
          event_id: string
          id: string
          kind: string
          required_volunteers: number
          status: string
          verified_by: string | null
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          ai_plan?: Json | null
          checklist?: NonNullable<Json>
          event_id: string
          id?: string
          kind?: string
          required_volunteers?: number
          status?: string
          verified_by?: string | null
          zone_id: string
        }
        Update: {
          ai_plan?: Json | null
          checklist?: NonNullable<Json>
          event_id?: string
          id?: string
          kind?: string
          required_volunteers?: number
          status?: string
          verified_by?: string | null
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cleanup_zones_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cleanup_zones_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cleanup_zones_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          audience: string
          event_id: string
          id: string
          name: string
          phone: string
          role_label: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          event_id: string
          id?: string
          name: string
          phone: string
          role_label: string
        }
        Update: {
          audience?: string
          event_id?: string
          id?: string
          name?: string
          phone?: string
          role_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_members: {
        Row: {
          created_at: string
          event_id: string
          role: string
          team_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          role: string
          team_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          role?: string
          team_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          name: string
          phase: string
          slug: string
          starts_at: string
          timezone: string
          venue_map_path: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          name: string
          phase?: string
          slug: string
          starts_at: string
          timezone?: string
          venue_map_path?: string | null
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          name?: string
          phase?: string
          slug?: string
          starts_at?: string
          timezone?: string
          venue_map_path?: string | null
        }
        Relationships: []
      }
      favorites: {
        Row: {
          performance_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          performance_id: string
          user_id: string
        }
        Update: {
          performance_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_performance_id_fkey"
            columns: ["performance_id"]
            isOneToOne: false
            referencedRelation: "performances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gate_status: {
        Row: {
          event_id: string
          is_open: boolean
          poi_id: string
          queue_level: string
          updated_at: string
          updated_by: string | null
          wait_min: number
        }
        ComputedFields: never
        Insert: {
          event_id: string
          is_open?: boolean
          poi_id: string
          queue_level?: string
          updated_at?: string
          updated_by?: string | null
          wait_min?: number
        }
        Update: {
          event_id?: string
          is_open?: boolean
          poi_id?: string
          queue_level?: string
          updated_at?: string
          updated_by?: string | null
          wait_min?: number
        }
        Relationships: [
          {
            foreignKeyName: "gate_status_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gate_status_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: true
            referencedRelation: "pois"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gate_status_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          ai_suggestion: Json | null
          assigned_team_id: string | null
          category: string
          created_at: string
          description: string
          event_id: string
          id: string
          photo_path: string | null
          reporter_id: string
          severity: string | null
          status: string
          x: number | null
          y: number | null
        }
        ComputedFields: never
        Insert: {
          ai_suggestion?: Json | null
          assigned_team_id?: string | null
          category: string
          created_at?: string
          description: string
          event_id: string
          id?: string
          photo_path?: string | null
          reporter_id: string
          severity?: string | null
          status?: string
          x?: number | null
          y?: number | null
        }
        Update: {
          ai_suggestion?: Json | null
          assigned_team_id?: string | null
          category?: string
          created_at?: string
          description?: string
          event_id?: string
          id?: string
          photo_path?: string | null
          reporter_id?: string
          severity?: string | null
          status?: string
          x?: number | null
          y?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "incidents_assigned_team_id_fkey"
            columns: ["assigned_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      info_pages: {
        Row: {
          audience: string
          body_md: string
          event_id: string
          id: string
          sort: number
          title: string
        }
        ComputedFields: never
        Insert: {
          audience: string
          body_md?: string
          event_id: string
          id?: string
          sort?: number
          title: string
        }
        Update: {
          audience?: string
          body_md?: string
          event_id?: string
          id?: string
          sort?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "info_pages_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          code: string
          event_id: string
          max_uses: number | null
          role: string
          team_id: string | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          event_id: string
          max_uses?: number | null
          role: string
          team_id?: string | null
          used_count?: number
        }
        Update: {
          code?: string
          event_id?: string
          max_uses?: number | null
          role?: string
          team_id?: string | null
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "invite_codes_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_codes_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      moments: {
        Row: {
          caption: string | null
          event_id: string
          id: string
          is_highlight: boolean
          performance_id: string | null
          photo_path: string
          sort: number
          taken_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          event_id: string
          id?: string
          is_highlight?: boolean
          performance_id?: string | null
          photo_path: string
          sort?: number
          taken_at?: string
          uploaded_by?: string | null
        }
        Update: {
          caption?: string | null
          event_id?: string
          id?: string
          is_highlight?: boolean
          performance_id?: string | null
          photo_path?: string
          sort?: number
          taken_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moments_performance_id_fkey"
            columns: ["performance_id"]
            isOneToOne: false
            referencedRelation: "performances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_claims: {
        Row: {
          activated_at: string
          code: string
          event_id: string
          id: string
          offer_id: string
          redeemed_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string
          code: string
          event_id: string
          id?: string
          offer_id: string
          redeemed_at?: string | null
          user_id: string
        }
        Update: {
          activated_at?: string
          code?: string
          event_id?: string
          id?: string
          offer_id?: string
          redeemed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_claims_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_claims_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          activation_id: string
          created_at: string
          description: string | null
          ends_at: string
          event_id: string
          id: string
          image_path: string | null
          is_active: boolean
          max_claims: number | null
          starts_at: string
          title: string
          value_label: string
        }
        ComputedFields: never
        Insert: {
          activation_id: string
          created_at?: string
          description?: string | null
          ends_at: string
          event_id: string
          id?: string
          image_path?: string | null
          is_active?: boolean
          max_claims?: number | null
          starts_at: string
          title: string
          value_label: string
        }
        Update: {
          activation_id?: string
          created_at?: string
          description?: string | null
          ends_at?: string
          event_id?: string
          id?: string
          image_path?: string | null
          is_active?: boolean
          max_claims?: number | null
          starts_at?: string
          title?: string
          value_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_activation_id_fkey"
            columns: ["activation_id"]
            isOneToOne: false
            referencedRelation: "activations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      performances: {
        Row: {
          artist_id: string
          delay_min: number
          ends_at: string
          event_id: string
          id: string
          stage_poi_id: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          artist_id: string
          delay_min?: number
          ends_at: string
          event_id: string
          id?: string
          stage_poi_id: string
          starts_at: string
          status?: string
        }
        Update: {
          artist_id?: string
          delay_min?: number
          ends_at?: string
          event_id?: string
          id?: string
          stage_poi_id?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "performances_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "artists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performances_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performances_stage_poi_id_fkey"
            columns: ["stage_poi_id"]
            isOneToOne: false
            referencedRelation: "pois"
            referencedColumns: ["id"]
          },
        ]
      }
      pois: {
        Row: {
          description: string | null
          event_id: string
          id: string
          is_public: boolean
          kind: string
          name: string
          x: number
          y: number
          zone_id: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          event_id: string
          id?: string
          is_public?: boolean
          kind: string
          name: string
          x: number
          y: number
          zone_id?: string | null
        }
        Update: {
          description?: string | null
          event_id?: string
          id?: string
          is_public?: boolean
          kind?: string
          name?: string
          x?: number
          y?: number
          zone_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pois_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pois_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          phone: string | null
          push_token: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          phone?: string | null
          push_token?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          phone?: string | null
          push_token?: string | null
        }
        Relationships: []
      }
      recaps: {
        Row: {
          day: string
          event_id: string
          id: string
          published_at: string | null
          pushed_at: string | null
          slides: NonNullable<Json>
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          day: string
          event_id: string
          id?: string
          published_at?: string | null
          pushed_at?: string | null
          slides?: NonNullable<Json>
          status?: string
          title: string
        }
        Update: {
          day?: string
          event_id?: string
          id?: string
          published_at?: string | null
          pushed_at?: string | null
          slides?: NonNullable<Json>
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "recaps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_assignments: {
        Row: {
          checked_in_at: string | null
          checked_out_at: string | null
          event_id: string
          shift_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string | null
          checked_out_at?: string | null
          event_id: string
          shift_id: string
          user_id: string
        }
        Update: {
          checked_in_at?: string | null
          checked_out_at?: string | null
          event_id?: string
          shift_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_assignments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_assignments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          ends_at: string
          event_id: string
          id: string
          post_poi_id: string | null
          starts_at: string
          team_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          ends_at: string
          event_id: string
          id?: string
          post_poi_id?: string | null
          starts_at: string
          team_id: string
          title: string
        }
        Update: {
          ends_at?: string
          event_id?: string
          id?: string
          post_poi_id?: string | null
          starts_at?: string
          team_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_post_poi_id_fkey"
            columns: ["post_poi_id"]
            isOneToOne: false
            referencedRelation: "pois"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      shuttle_departures: {
        Row: {
          delay_min: number
          event_id: string
          id: string
          line_id: string
          scheduled_at: string
          status: string
          stop_name: string
        }
        ComputedFields: never
        Insert: {
          delay_min?: number
          event_id: string
          id?: string
          line_id: string
          scheduled_at: string
          status?: string
          stop_name: string
        }
        Update: {
          delay_min?: number
          event_id?: string
          id?: string
          line_id?: string
          scheduled_at?: string
          status?: string
          stop_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "shuttle_departures_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shuttle_departures_line_id_fkey"
            columns: ["line_id"]
            isOneToOne: false
            referencedRelation: "shuttle_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      shuttle_lines: {
        Row: {
          color: string
          event_id: string
          id: string
          name: string
          stops: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          color?: string
          event_id: string
          id?: string
          name: string
          stops?: NonNullable<Json>
        }
        Update: {
          color?: string
          event_id?: string
          id?: string
          name?: string
          stops?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "shuttle_lines_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          description: string | null
          due_at: string | null
          event_id: string
          id: string
          poi_id: string | null
          priority: string
          shift_id: string | null
          status: string
          team_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          description?: string | null
          due_at?: string | null
          event_id: string
          id?: string
          poi_id?: string | null
          priority?: string
          shift_id?: string | null
          status?: string
          team_id?: string | null
          title: string
        }
        Update: {
          assignee_id?: string | null
          description?: string | null
          due_at?: string | null
          event_id?: string
          id?: string
          poi_id?: string | null
          priority?: string
          shift_id?: string | null
          status?: string
          team_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_poi_id_fkey"
            columns: ["poi_id"]
            isOneToOne: false
            referencedRelation: "pois"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          color: string
          event_id: string
          id: string
          lead_id: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          event_id: string
          id?: string
          lead_id?: string | null
          name: string
        }
        Update: {
          color?: string
          event_id?: string
          id?: string
          lead_id?: string | null
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teams_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      zone_crowd: {
        Row: {
          event_id: string
          level: string
          updated_at: string
          updated_by: string | null
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          level?: string
          updated_at?: string
          updated_by?: string | null
          zone_id: string
        }
        Update: {
          event_id?: string
          level?: string
          updated_at?: string
          updated_by?: string | null
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "zone_crowd_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zone_crowd_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "zone_crowd_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: true
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      zones: {
        Row: {
          area_weight: number
          color: string
          event_id: string
          id: string
          kind: string
          name: string
          polygon: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          area_weight?: number
          color?: string
          event_id: string
          id?: string
          kind?: string
          name: string
          polygon?: NonNullable<Json>
        }
        Update: {
          area_weight?: number
          color?: string
          event_id?: string
          id?: string
          kind?: string
          name?: string
          polygon?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "zones_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_offer: {
        Args: { p_offer_id: string }
        Returns: {
          activated_at: string
          code: string
          event_id: string
          id: string
          offer_id: string
          redeemed_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "offer_claims"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      alert_push_tokens: {
        Args: { p_alert_id: string }
        Returns: {
          push_token: string
        }[]
      }
      alert_visible: {
        Args: { p_audience: Json; p_event_id: string }
        Returns: boolean
      }
      can_manage_team: {
        Args: { p_event_id: string; p_team_id: string }
        Returns: boolean
      }
      has_offer_claim: { Args: { p_offer_id: string }; Returns: boolean }
      is_lead_of: { Args: { p_team_id: string }; Returns: boolean }
      is_member: { Args: { p_event_id: string }; Returns: boolean }
      is_organizer: { Args: { p_event_id: string }; Returns: boolean }
      is_posted_at: { Args: { p_poi_id: string }; Returns: boolean }
      is_seller_of: { Args: { p_activation_id: string }; Returns: boolean }
      my_current_zone: { Args: { p_event_id: string }; Returns: string }
      my_role: { Args: { p_event_id: string }; Returns: string }
      my_team: { Args: { p_event_id: string }; Returns: string }
      redeem_offer_code: {
        Args: { p_code: string; p_event_id: string }
        Returns: {
          activated_at: string
          code: string
          event_id: string
          id: string
          offer_id: string
          redeemed_at: string | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "offer_claims"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shares_event_with: { Args: { p_user_id: string }; Returns: boolean }
      storage_event_id: { Args: { p_name: string }; Returns: string }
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
