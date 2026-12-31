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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ad_consent_choices_v2: {
        Row: {
          ad_storage: string | null
          ad_user_data: string
          consent_version: number
          decided_at: string
          origin: string
          seq: number
          visitor_hash: string
        }
        ComputedFields: never
        Insert: {
          ad_storage?: string | null
          ad_user_data: string
          consent_version: number
          decided_at?: string
          origin: string
          seq: number
          visitor_hash: string
        }
        Update: {
          ad_storage?: string | null
          ad_user_data?: string
          consent_version?: number
          decided_at?: string
          origin?: string
          seq?: number
          visitor_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_consent_choices_v2_visitor_hash_fkey"
            columns: ["visitor_hash"]
            isOneToOne: false
            referencedRelation: "ad_consent_subjects_v2"
            referencedColumns: ["visitor_hash"]
          },
        ]
      }
      ad_consent_decisions: {
        Row: {
          ad_storage: string | null
          ad_user_data: string
          consent_version: number
          created_at: string
          decided_at: string
          id: string
          origin: string
          seq: number
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          ad_storage?: string | null
          ad_user_data: string
          consent_version?: number
          created_at?: string
          decided_at?: string
          id?: string
          origin?: string
          seq: number
          ticket_id: string
        }
        Update: {
          ad_storage?: string | null
          ad_user_data?: string
          consent_version?: number
          created_at?: string
          decided_at?: string
          id?: string
          origin?: string
          seq?: number
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_consent_decisions_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "ad_consent_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_consent_subjects_v2: {
        Row: {
          ad_storage: string | null
          ad_user_data: string | null
          seq: number
          token_hash: string
          updated_at: string
          visitor_hash: string
        }
        ComputedFields: never
        Insert: {
          ad_storage?: string | null
          ad_user_data?: string | null
          seq?: number
          token_hash: string
          updated_at?: string
          visitor_hash: string
        }
        Update: {
          ad_storage?: string | null
          ad_user_data?: string | null
          seq?: number
          token_hash?: string
          updated_at?: string
          visitor_hash?: string
        }
        Relationships: []
      }
      ad_consent_tickets: {
        Row: {
          click_ref: string | null
          created_at: string
          gbraid: string | null
          gclid: string | null
          id: string
          last_seq: number
          token_hash: string
          updated_at: string
          wbraid: string | null
        }
        ComputedFields: never
        Insert: {
          click_ref?: string | null
          created_at?: string
          gbraid?: string | null
          gclid?: string | null
          id?: string
          last_seq?: number
          token_hash: string
          updated_at?: string
          wbraid?: string | null
        }
        Update: {
          click_ref?: string | null
          created_at?: string
          gbraid?: string | null
          gclid?: string | null
          id?: string
          last_seq?: number
          token_hash?: string
          updated_at?: string
          wbraid?: string | null
        }
        Relationships: []
      }
      ad_visit_pages: {
        Row: {
          action: string | null
          campaign_id: string | null
          consent_ads: string | null
          country_code: string | null
          created_at: string
          device: string | null
          duration_ms: number
          entered_at: string
          has_click_id: boolean
          id: string
          is_bot: boolean
          language: string | null
          last_seen_at: string
          max_scroll_pct: number
          page_path: string
          page_view_id: string
          referrer_host: string | null
          scroll_direction_changes: number
          seq: number
          traffic_source: string
          utm_campaign: string | null
          visible_ms: number
          visit_id: string
          visitor_hash: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          campaign_id?: string | null
          consent_ads?: string | null
          country_code?: string | null
          created_at?: string
          device?: string | null
          duration_ms?: number
          entered_at: string
          has_click_id?: boolean
          id?: string
          is_bot?: boolean
          language?: string | null
          last_seen_at: string
          max_scroll_pct?: number
          page_path: string
          page_view_id: string
          referrer_host?: string | null
          scroll_direction_changes?: number
          seq?: number
          traffic_source?: string
          utm_campaign?: string | null
          visible_ms?: number
          visit_id: string
          visitor_hash?: string | null
        }
        Update: {
          action?: string | null
          campaign_id?: string | null
          consent_ads?: string | null
          country_code?: string | null
          created_at?: string
          device?: string | null
          duration_ms?: number
          entered_at?: string
          has_click_id?: boolean
          id?: string
          is_bot?: boolean
          language?: string | null
          last_seen_at?: string
          max_scroll_pct?: number
          page_path?: string
          page_view_id?: string
          referrer_host?: string | null
          scroll_direction_changes?: number
          seq?: number
          traffic_source?: string
          utm_campaign?: string | null
          visible_ms?: number
          visit_id?: string
          visitor_hash?: string | null
        }
        Relationships: []
      }
      admin_views: {
        Row: {
          created_at: string
          filters: NonNullable<Json>
          id: string
          is_shared: boolean
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          is_shared?: boolean
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          is_shared?: boolean
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      ads_conversion_outbox: {
        Row: {
          account_id: string
          attempts: number
          consent_ad_user_data: string | null
          consent_seq: number | null
          consent_visitor_hash: string | null
          conversion_action_id: string
          created_at: string
          currency: string | null
          event_source: string | null
          event_time: string
          evidence: string | null
          gbraid: string | null
          gclid: string | null
          historical_export_approved_at: string | null
          id: string
          inflight_since: string | null
          is_test: boolean
          last_attempt_at: string | null
          last_error: string | null
          lead_id: string
          legacy_import: boolean
          next_attempt_at: string
          payload_frozen_at: string | null
          phase: string
          phase_source: string | null
          recovered_count: number
          request_id: string | null
          status: string
          submitted_at: string | null
          updated_at: string
          value_cents: number | null
          warnings: Json | null
          wbraid: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          attempts?: number
          consent_ad_user_data?: string | null
          consent_seq?: number | null
          consent_visitor_hash?: string | null
          conversion_action_id: string
          created_at?: string
          currency?: string | null
          event_source?: string | null
          event_time: string
          evidence?: string | null
          gbraid?: string | null
          gclid?: string | null
          historical_export_approved_at?: string | null
          id?: string
          inflight_since?: string | null
          is_test?: boolean
          last_attempt_at?: string | null
          last_error?: string | null
          lead_id: string
          legacy_import?: boolean
          next_attempt_at?: string
          payload_frozen_at?: string | null
          phase: string
          phase_source?: string | null
          recovered_count?: number
          request_id?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          value_cents?: number | null
          warnings?: Json | null
          wbraid?: string | null
        }
        Update: {
          account_id?: string
          attempts?: number
          consent_ad_user_data?: string | null
          consent_seq?: number | null
          consent_visitor_hash?: string | null
          conversion_action_id?: string
          created_at?: string
          currency?: string | null
          event_source?: string | null
          event_time?: string
          evidence?: string | null
          gbraid?: string | null
          gclid?: string | null
          historical_export_approved_at?: string | null
          id?: string
          inflight_since?: string | null
          is_test?: boolean
          last_attempt_at?: string | null
          last_error?: string | null
          lead_id?: string
          legacy_import?: boolean
          next_attempt_at?: string
          payload_frozen_at?: string | null
          phase?: string
          phase_source?: string | null
          recovered_count?: number
          request_id?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
          value_cents?: number | null
          warnings?: Json | null
          wbraid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ads_conversion_outbox_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_lead_match_candidate_history: {
        Row: {
          actor_id: string | null
          candidate_id: string
          created_at: string
          id: string
          new_value: NonNullable<Json>
          old_value: Json | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          candidate_id: string
          created_at?: string
          id?: string
          new_value: NonNullable<Json>
          old_value?: Json | null
        }
        Update: {
          actor_id?: string | null
          candidate_id?: string
          created_at?: string
          id?: string
          new_value?: NonNullable<Json>
          old_value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "ads_lead_match_candidate_history_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "ads_lead_match_candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_lead_match_candidates: {
        Row: {
          anchor_event_id: string | null
          anchor_visit_id: string | null
          confidence: string
          consent_status: string
          counter_evidence: string | null
          created_at: string
          delta_minutes: number
          evidence_type: string
          first_contact_at: string
          has_click_id: boolean
          id: string
          lead_id: string
          note: string | null
          page_path: string | null
          review_note: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          signal_at: string
          signal_type: string
          source_version: string
          stable_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anchor_event_id?: string | null
          anchor_visit_id?: string | null
          confidence: string
          consent_status?: string
          counter_evidence?: string | null
          created_at?: string
          delta_minutes: number
          evidence_type: string
          first_contact_at: string
          has_click_id?: boolean
          id?: string
          lead_id: string
          note?: string | null
          page_path?: string | null
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signal_at: string
          signal_type: string
          source_version?: string
          stable_key: string
          updated_at?: string
        }
        Update: {
          anchor_event_id?: string | null
          anchor_visit_id?: string | null
          confidence?: string
          consent_status?: string
          counter_evidence?: string | null
          created_at?: string
          delta_minutes?: number
          evidence_type?: string
          first_contact_at?: string
          has_click_id?: boolean
          id?: string
          lead_id?: string
          note?: string | null
          page_path?: string | null
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          signal_at?: string
          signal_type?: string
          source_version?: string
          stable_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ads_lead_match_candidates_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      ads_migration_policy: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          backfill_start_at: string | null
          created_at: string
          id: number
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          backfill_start_at?: string | null
          created_at?: string
          id?: number
          note?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          backfill_start_at?: string | null
          created_at?: string
          id?: number
          note?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ads_worker_checkpoint: {
        Row: {
          cursor_value: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cursor_value?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          cursor_value?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      attachment_access_log: {
        Row: {
          action: string
          actor_id: string | null
          attachment_id: string
          created_at: string
          id: string
          quote_request_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          attachment_id: string
          created_at?: string
          id?: string
          quote_request_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          attachment_id?: string
          created_at?: string
          id?: string
          quote_request_id?: string | null
        }
        Relationships: []
      }
      booking_charges: {
        Row: {
          amount_cents: number | null
          charge_key: string
          contractor_id: string | null
          created_at: string
          reference: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          charge_key: string
          contractor_id?: string | null
          created_at?: string
          reference?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number | null
          charge_key?: string
          contractor_id?: string | null
          created_at?: string
          reference?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_charges_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_office_changes: {
        Row: {
          account_id: string
          actor_id: string
          actor_label: string | null
          amount_cents: number | null
          balance_after_cents: number | null
          change_key: string
          created_at: string
          fingerprint: string
          reason: string | null
          technician_id: string
          transaction_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          actor_id: string
          actor_label?: string | null
          amount_cents?: number | null
          balance_after_cents?: number | null
          change_key: string
          created_at?: string
          fingerprint: string
          reason?: string | null
          technician_id: string
          transaction_id?: string | null
        }
        Update: {
          account_id?: string
          actor_id?: string
          actor_label?: string | null
          amount_cents?: number | null
          balance_after_cents?: number | null
          change_key?: string
          created_at?: string
          fingerprint?: string
          reason?: string | null
          technician_id?: string
          transaction_id?: string | null
        }
        Relationships: []
      }
      catalog_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          diff: NonNullable<Json>
          id: string
          version_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          diff?: NonNullable<Json>
          id?: string
          version_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          diff?: NonNullable<Json>
          id?: string
          version_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalog_audit_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "catalog_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_items: {
        Row: {
          active: boolean
          description_en: string | null
          description_nl: string | null
          id: string
          item_key: string
          kind: string
          label_en: string
          label_nl: string
          max_qty: number | null
          meta: NonNullable<Json>
          price_inc_vat_cents: number
          show_in_quotes: boolean
          show_on_website: boolean
          sort: number
          unit: string
          vat_rate_bps: number
          version_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          description_en?: string | null
          description_nl?: string | null
          id?: string
          item_key: string
          kind: string
          label_en: string
          label_nl: string
          max_qty?: number | null
          meta?: NonNullable<Json>
          price_inc_vat_cents: number
          show_in_quotes?: boolean
          show_on_website?: boolean
          sort?: number
          unit?: string
          vat_rate_bps?: number
          version_id: string
        }
        Update: {
          active?: boolean
          description_en?: string | null
          description_nl?: string | null
          id?: string
          item_key?: string
          kind?: string
          label_en?: string
          label_nl?: string
          max_qty?: number | null
          meta?: NonNullable<Json>
          price_inc_vat_cents?: number
          show_in_quotes?: boolean
          show_on_website?: boolean
          sort?: number
          unit?: string
          vat_rate_bps?: number
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_items_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "catalog_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          published_at: string | null
          published_by: string | null
          service_id: string
          status: string
          version_key: string | null
          version_no: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          published_at?: string | null
          published_by?: string | null
          service_id: string
          status?: string
          version_key?: string | null
          version_no: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          published_at?: string | null
          published_by?: string | null
          service_id?: string
          status?: string
          version_key?: string | null
          version_no?: number
        }
        Relationships: []
      }
      contact_route_review_history: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          new_value: NonNullable<Json>
          old_value: Json | null
          route_key: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value: NonNullable<Json>
          old_value?: Json | null
          route_key: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: NonNullable<Json>
          old_value?: Json | null
          route_key?: string
        }
        Relationships: []
      }
      contact_route_reviews: {
        Row: {
          anchor_event_id: string | null
          contact_status: string
          created_at: string
          historical_import: boolean
          lead_id: string | null
          note: string | null
          outcome: string | null
          revenue_cents: number | null
          reviewed_by: string | null
          route_key: string
          updated_at: string
          verification_source: string | null
        }
        ComputedFields: never
        Insert: {
          anchor_event_id?: string | null
          contact_status?: string
          created_at?: string
          historical_import?: boolean
          lead_id?: string | null
          note?: string | null
          outcome?: string | null
          revenue_cents?: number | null
          reviewed_by?: string | null
          route_key: string
          updated_at?: string
          verification_source?: string | null
        }
        Update: {
          anchor_event_id?: string | null
          contact_status?: string
          created_at?: string
          historical_import?: boolean
          lead_id?: string | null
          note?: string | null
          outcome?: string | null
          revenue_cents?: number | null
          reviewed_by?: string | null
          route_key?: string
          updated_at?: string
          verification_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_route_reviews_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      contractor_applications: {
        Row: {
          availability: string[]
          certification_notes: string | null
          certifications: string[]
          city: string | null
          company_name: string
          contact_name: string
          contractor_id: string | null
          created_at: string
          document_paths: string[]
          email: string
          emergency_available: boolean
          iban: string | null
          id: string
          insurer: string | null
          invite_id: string | null
          invoice_email: string | null
          kvk_number: string
          notes: string | null
          phone: string
          policy_number: string | null
          postal_code: string | null
          service_areas: string[]
          specialties: string[]
          status: string
          street: string | null
          telegram_user_id: number | null
          telegram_username: string | null
          terms_accepted: boolean
          terms_accepted_at: string | null
          travel_radius_km: number
          updated_at: string
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          availability?: string[]
          certification_notes?: string | null
          certifications?: string[]
          city?: string | null
          company_name: string
          contact_name: string
          contractor_id?: string | null
          created_at?: string
          document_paths?: string[]
          email: string
          emergency_available?: boolean
          iban?: string | null
          id?: string
          insurer?: string | null
          invite_id?: string | null
          invoice_email?: string | null
          kvk_number: string
          notes?: string | null
          phone: string
          policy_number?: string | null
          postal_code?: string | null
          service_areas?: string[]
          specialties?: string[]
          status?: string
          street?: string | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          terms_accepted?: boolean
          terms_accepted_at?: string | null
          travel_radius_km?: number
          updated_at?: string
          vat_number?: string | null
        }
        Update: {
          availability?: string[]
          certification_notes?: string | null
          certifications?: string[]
          city?: string | null
          company_name?: string
          contact_name?: string
          contractor_id?: string | null
          created_at?: string
          document_paths?: string[]
          email?: string
          emergency_available?: boolean
          iban?: string | null
          id?: string
          insurer?: string | null
          invite_id?: string | null
          invoice_email?: string | null
          kvk_number?: string
          notes?: string | null
          phone?: string
          policy_number?: string | null
          postal_code?: string | null
          service_areas?: string[]
          specialties?: string[]
          status?: string
          street?: string | null
          telegram_user_id?: number | null
          telegram_username?: string | null
          terms_accepted?: boolean
          terms_accepted_at?: string | null
          travel_radius_km?: number
          updated_at?: string
          vat_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contractor_applications_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contractor_applications_invite_id_fkey"
            columns: ["invite_id"]
            isOneToOne: false
            referencedRelation: "contractor_invites"
            referencedColumns: ["id"]
          },
        ]
      }
      contractor_invites: {
        Row: {
          application_id: string | null
          created_at: string
          email: string | null
          expires_at: string
          id: string
          note: string | null
          token: string
          updated_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          created_at?: string
          email?: string | null
          expires_at?: string
          id?: string
          note?: string | null
          token: string
          updated_at?: string
          used_at?: string | null
        }
        Update: {
          application_id?: string | null
          created_at?: string
          email?: string | null
          expires_at?: string
          id?: string
          note?: string | null
          token?: string
          updated_at?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contractor_invites_application_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "contractor_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      contractor_transactions: {
        Row: {
          amount_cents: number
          balance_after_cents: number
          contractor_id: string
          created_at: string
          id: string
          invoice_pdf_url: string | null
          invoice_url: string | null
          kind: string
          lead_id: string | null
          note: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          balance_after_cents: number
          contractor_id: string
          created_at?: string
          id?: string
          invoice_pdf_url?: string | null
          invoice_url?: string | null
          kind: string
          lead_id?: string | null
          note?: string | null
        }
        Update: {
          amount_cents?: number
          balance_after_cents?: number
          contractor_id?: string
          created_at?: string
          id?: string
          invoice_pdf_url?: string | null
          invoice_url?: string | null
          kind?: string
          lead_id?: string | null
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contractor_transactions_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contractor_transactions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      contractors: {
        Row: {
          avg_rating: number | null
          balance_cents: number
          company: string | null
          created_at: string
          email: string | null
          five_star_reviews: number
          iban: string | null
          id: string
          invoice_email: string | null
          is_active: boolean
          is_test: boolean
          last_storing_claim_at: string | null
          name: string
          notes: string | null
          phone: string | null
          prev_storing_claim_at: string | null
          review_count: number
          telegram_user_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avg_rating?: number | null
          balance_cents?: number
          company?: string | null
          created_at?: string
          email?: string | null
          five_star_reviews?: number
          iban?: string | null
          id?: string
          invoice_email?: string | null
          is_active?: boolean
          is_test?: boolean
          last_storing_claim_at?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          prev_storing_claim_at?: string | null
          review_count?: number
          telegram_user_id?: number | null
          updated_at?: string
        }
        Update: {
          avg_rating?: number | null
          balance_cents?: number
          company?: string | null
          created_at?: string
          email?: string | null
          five_star_reviews?: number
          iban?: string | null
          id?: string
          invoice_email?: string | null
          is_active?: boolean
          is_test?: boolean
          last_storing_claim_at?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          prev_storing_claim_at?: string | null
          review_count?: number
          telegram_user_id?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      conversion_events: {
        Row: {
          bot_reason: string | null
          click_ref: string | null
          consent_ad_storage: string | null
          consent_ad_user_data: string | null
          consent_ticket_id: string | null
          consent_visitor_hash: string | null
          conversion_type: string
          created_at: string
          cta_location: string
          device: string
          event_id: string | null
          event_name: string
          gbraid: string | null
          gclid: string | null
          id: string
          is_bot: boolean
          is_internal: boolean
          language: string
          lead_id: string | null
          page_path: string
          referrer_host: string | null
          source: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
          wbraid: string | null
        }
        ComputedFields: never
        Insert: {
          bot_reason?: string | null
          click_ref?: string | null
          consent_ad_storage?: string | null
          consent_ad_user_data?: string | null
          consent_ticket_id?: string | null
          consent_visitor_hash?: string | null
          conversion_type: string
          created_at?: string
          cta_location?: string
          device?: string
          event_id?: string | null
          event_name: string
          gbraid?: string | null
          gclid?: string | null
          id?: string
          is_bot?: boolean
          is_internal?: boolean
          language?: string
          lead_id?: string | null
          page_path: string
          referrer_host?: string | null
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          wbraid?: string | null
        }
        Update: {
          bot_reason?: string | null
          click_ref?: string | null
          consent_ad_storage?: string | null
          consent_ad_user_data?: string | null
          consent_ticket_id?: string | null
          consent_visitor_hash?: string | null
          conversion_type?: string
          created_at?: string
          cta_location?: string
          device?: string
          event_id?: string | null
          event_name?: string
          gbraid?: string | null
          gclid?: string | null
          id?: string
          is_bot?: boolean
          is_internal?: boolean
          language?: string
          lead_id?: string | null
          page_path?: string
          referrer_host?: string | null
          source?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          wbraid?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      form_test_links: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          idempotency_key: string | null
          label: string | null
          quote_request_id: string | null
          target_path: string
          token_hash: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          idempotency_key?: string | null
          label?: string | null
          quote_request_id?: string | null
          target_path: string
          token_hash: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          idempotency_key?: string | null
          label?: string | null
          quote_request_id?: string | null
          target_path?: string
          token_hash?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "form_test_links_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: true
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      google_ads_keyword_market_cache: {
        Row: {
          avg_monthly_searches: number | null
          competition: string | null
          competition_index: number | null
          fetched_at: string
          geo_target: string
          high_top_of_page_bid_micros: number | null
          id: string
          keyword: string
          language_code: string
          low_top_of_page_bid_micros: number | null
        }
        ComputedFields: never
        Insert: {
          avg_monthly_searches?: number | null
          competition?: string | null
          competition_index?: number | null
          fetched_at?: string
          geo_target: string
          high_top_of_page_bid_micros?: number | null
          id?: string
          keyword: string
          language_code: string
          low_top_of_page_bid_micros?: number | null
        }
        Update: {
          avg_monthly_searches?: number | null
          competition?: string | null
          competition_index?: number | null
          fetched_at?: string
          geo_target?: string
          high_top_of_page_bid_micros?: number | null
          id?: string
          keyword?: string
          language_code?: string
          low_top_of_page_bid_micros?: number | null
        }
        Relationships: []
      }
      lead_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          changes: NonNullable<Json>
          created_at: string
          id: string
          lead_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          lead_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          changes?: NonNullable<Json>
          created_at?: string
          id?: string
          lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_audit_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_completion_proofs: {
        Row: {
          before_photo_path: string | null
          before_skipped_reason: string | null
          completed_at: string | null
          contractor_id: string
          created_at: string
          id: string
          lead_id: string
          result_photo_path: string | null
          retention_expires_at: string
          signature_expires_at: string | null
          signature_path: string | null
          signature_token_hash: string | null
          signed_at: string | null
          started_at: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          before_photo_path?: string | null
          before_skipped_reason?: string | null
          completed_at?: string | null
          contractor_id: string
          created_at?: string
          id?: string
          lead_id: string
          result_photo_path?: string | null
          retention_expires_at?: string
          signature_expires_at?: string | null
          signature_path?: string | null
          signature_token_hash?: string | null
          signed_at?: string | null
          started_at?: string
          state?: string
          updated_at?: string
        }
        Update: {
          before_photo_path?: string | null
          before_skipped_reason?: string | null
          completed_at?: string | null
          contractor_id?: string
          created_at?: string
          id?: string
          lead_id?: string
          result_photo_path?: string | null
          retention_expires_at?: string
          signature_expires_at?: string | null
          signature_path?: string | null
          signature_token_hash?: string | null
          signed_at?: string | null
          started_at?: string
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_completion_proofs_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_completion_proofs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_deliveries: {
        Row: {
          attempts: number
          contractor_id: string
          created_at: string
          last_error: string | null
          lead_id: string
          lease_until: string | null
          next_attempt_at: string
          sent_at: string | null
          status: string
          telegram_message_id: number | null
          telegram_user_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          contractor_id: string
          created_at?: string
          last_error?: string | null
          lead_id: string
          lease_until?: string | null
          next_attempt_at?: string
          sent_at?: string | null
          status?: string
          telegram_message_id?: number | null
          telegram_user_id?: number | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          contractor_id?: string
          created_at?: string
          last_error?: string | null
          lead_id?: string
          lease_until?: string | null
          next_attempt_at?: string
          sent_at?: string | null
          status?: string
          telegram_message_id?: number | null
          telegram_user_id?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_deliveries_contractor_id_fkey"
            columns: ["contractor_id"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_deliveries_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: true
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_job_prices: {
        Row: {
          created_at: string
          job_type: string
          label: string | null
          price_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          job_type: string
          label?: string | null
          price_cents?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          job_type?: string
          label?: string | null
          price_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      lead_notification_outbox: {
        Row: {
          channel: string
          created_at: string
          id: string
          last_error: string | null
          lead_id: string
          payload: NonNullable<Json>
          retry_count: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          id?: string
          last_error?: string | null
          lead_id: string
          payload?: NonNullable<Json>
          retry_count?: number
          status?: string
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          last_error?: string | null
          lead_id?: string
          payload?: NonNullable<Json>
          retry_count?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_notification_outbox_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_reminder_config: {
        Row: {
          created_at: string
          id: number
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: number
          token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: number
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      lead_reminders: {
        Row: {
          attempts: number
          created_at: string
          dispatched_at: string
          lead_id: string
          lease_until: string
          sent_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          dispatched_at: string
          lead_id: string
          lease_until: string
          sent_at?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          dispatched_at?: string
          lead_id?: string
          lease_until?: string
          sent_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_reminders_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_settings: {
        Row: {
          busy_window_minutes: number
          claim_delay_seconds: number
          claim_priority_enabled: boolean
          created_at: string
          default_price_cents: number
          escalation_planned_minutes: number
          escalation_urgent_minutes: number
          id: number
          priority_chat_id: string | null
          priority_group_enabled: boolean
          priority_wait_planned_seconds: number
          priority_wait_urgent_seconds: number
          updated_at: string
          urgent_price_cents: number
        }
        ComputedFields: never
        Insert: {
          busy_window_minutes?: number
          claim_delay_seconds?: number
          claim_priority_enabled?: boolean
          created_at?: string
          default_price_cents?: number
          escalation_planned_minutes?: number
          escalation_urgent_minutes?: number
          id?: number
          priority_chat_id?: string | null
          priority_group_enabled?: boolean
          priority_wait_planned_seconds?: number
          priority_wait_urgent_seconds?: number
          updated_at?: string
          urgent_price_cents?: number
        }
        Update: {
          busy_window_minutes?: number
          claim_delay_seconds?: number
          claim_priority_enabled?: boolean
          created_at?: string
          default_price_cents?: number
          escalation_planned_minutes?: number
          escalation_urgent_minutes?: number
          id?: number
          priority_chat_id?: string | null
          priority_group_enabled?: boolean
          priority_wait_planned_seconds?: number
          priority_wait_urgent_seconds?: number
          updated_at?: string
          urgent_price_cents?: number
        }
        Relationships: []
      }
      leads: {
        Row: {
          acquisition_channel: string | null
          ad_click_evidence: string | null
          ad_click_evidence_detail: string | null
          ad_click_linked_at: string | null
          ad_click_linked_by: string | null
          ad_consent_ad_user_data: string | null
          address: string | null
          ads_conversion_value_cents: number | null
          ads_upload_error: string | null
          ads_upload_status: string | null
          ads_uploaded_at: string | null
          agreed_price_details: string | null
          city: string | null
          claimed_at: string | null
          claimed_by: string | null
          consent_ticket_id: string | null
          consent_visitor_hash: string | null
          contact_attempts: number
          created_at: string
          customer_email: string | null
          customer_first_contact_at: string | null
          customer_language: string | null
          customer_name: string
          customer_phone: string
          customer_price_cents: number | null
          description: string | null
          dispatched_at: string | null
          disqualification_reason: string | null
          disqualified_at: string | null
          duplicate_of_id: string | null
          escalated_at: string | null
          escalation_attempts: number
          escalation_claimed_at: string | null
          escalation_minutes: number | null
          external_ref: string | null
          first_contact_at: string | null
          gbraid: string | null
          gclid: string | null
          id: string
          idempotency_key: string | null
          image_urls: string[]
          install_preference: string | null
          intake_session_id: string | null
          intent: string | null
          invoiced_amount_cents: number | null
          is_test: boolean
          is_urgent: boolean
          job_type: string
          last_customer_message_at: string | null
          last_customer_message_estimated: boolean
          next_step_at: string | null
          next_step_kind: Database["public"]["Enums"]["lead_step_kind"] | null
          outcome: Database["public"]["Enums"]["lead_outcome"] | null
          outcome_at: string | null
          outcome_note: string | null
          postal_code: string | null
          price_cents: number
          price_status: string
          pricing_note: string | null
          pricing_type: Database["public"]["Enums"]["enum_pricing_type"]
          priority_message_id: number | null
          priority_sent_at: string | null
          public_released_at: string | null
          qualification_note: string | null
          qualified_at: string | null
          qualified_by: string | null
          quote_base_price_cents: number | null
          quote_kind: string | null
          quote_options: Json | null
          quote_package: string | null
          ref_number: number
          reminder_sent_at: string | null
          review_closed_at: string | null
          review_rating: number | null
          review_requested_at: string | null
          review_sent_at: string | null
          reviewed_at: string | null
          schedule_prompt_at: string | null
          schedule_prompt_count: number
          scheduled_at: string | null
          scheduled_slot: string | null
          service: string | null
          source: string
          source_page: string | null
          source_path: string | null
          status: string
          telegram_message_id: number | null
          updated_at: string
          wbraid: string | null
        }
        ComputedFields: never
        Insert: {
          acquisition_channel?: string | null
          ad_click_evidence?: string | null
          ad_click_evidence_detail?: string | null
          ad_click_linked_at?: string | null
          ad_click_linked_by?: string | null
          ad_consent_ad_user_data?: string | null
          address?: string | null
          ads_conversion_value_cents?: number | null
          ads_upload_error?: string | null
          ads_upload_status?: string | null
          ads_uploaded_at?: string | null
          agreed_price_details?: string | null
          city?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          consent_ticket_id?: string | null
          consent_visitor_hash?: string | null
          contact_attempts?: number
          created_at?: string
          customer_email?: string | null
          customer_first_contact_at?: string | null
          customer_language?: string | null
          customer_name: string
          customer_phone: string
          customer_price_cents?: number | null
          description?: string | null
          dispatched_at?: string | null
          disqualification_reason?: string | null
          disqualified_at?: string | null
          duplicate_of_id?: string | null
          escalated_at?: string | null
          escalation_attempts?: number
          escalation_claimed_at?: string | null
          escalation_minutes?: number | null
          external_ref?: string | null
          first_contact_at?: string | null
          gbraid?: string | null
          gclid?: string | null
          id?: string
          idempotency_key?: string | null
          image_urls?: string[]
          install_preference?: string | null
          intake_session_id?: string | null
          intent?: string | null
          invoiced_amount_cents?: number | null
          is_test?: boolean
          is_urgent?: boolean
          job_type: string
          last_customer_message_at?: string | null
          last_customer_message_estimated?: boolean
          next_step_at?: string | null
          next_step_kind?: Database["public"]["Enums"]["lead_step_kind"] | null
          outcome?: Database["public"]["Enums"]["lead_outcome"] | null
          outcome_at?: string | null
          outcome_note?: string | null
          postal_code?: string | null
          price_cents?: number
          price_status?: string
          pricing_note?: string | null
          pricing_type?: Database["public"]["Enums"]["enum_pricing_type"]
          priority_message_id?: number | null
          priority_sent_at?: string | null
          public_released_at?: string | null
          qualification_note?: string | null
          qualified_at?: string | null
          qualified_by?: string | null
          quote_base_price_cents?: number | null
          quote_kind?: string | null
          quote_options?: Json | null
          quote_package?: string | null
          ref_number?: number
          reminder_sent_at?: string | null
          review_closed_at?: string | null
          review_rating?: number | null
          review_requested_at?: string | null
          review_sent_at?: string | null
          reviewed_at?: string | null
          schedule_prompt_at?: string | null
          schedule_prompt_count?: number
          scheduled_at?: string | null
          scheduled_slot?: string | null
          service?: string | null
          source?: string
          source_page?: string | null
          source_path?: string | null
          status?: string
          telegram_message_id?: number | null
          updated_at?: string
          wbraid?: string | null
        }
        Update: {
          acquisition_channel?: string | null
          ad_click_evidence?: string | null
          ad_click_evidence_detail?: string | null
          ad_click_linked_at?: string | null
          ad_click_linked_by?: string | null
          ad_consent_ad_user_data?: string | null
          address?: string | null
          ads_conversion_value_cents?: number | null
          ads_upload_error?: string | null
          ads_upload_status?: string | null
          ads_uploaded_at?: string | null
          agreed_price_details?: string | null
          city?: string | null
          claimed_at?: string | null
          claimed_by?: string | null
          consent_ticket_id?: string | null
          consent_visitor_hash?: string | null
          contact_attempts?: number
          created_at?: string
          customer_email?: string | null
          customer_first_contact_at?: string | null
          customer_language?: string | null
          customer_name?: string
          customer_phone?: string
          customer_price_cents?: number | null
          description?: string | null
          dispatched_at?: string | null
          disqualification_reason?: string | null
          disqualified_at?: string | null
          duplicate_of_id?: string | null
          escalated_at?: string | null
          escalation_attempts?: number
          escalation_claimed_at?: string | null
          escalation_minutes?: number | null
          external_ref?: string | null
          first_contact_at?: string | null
          gbraid?: string | null
          gclid?: string | null
          id?: string
          idempotency_key?: string | null
          image_urls?: string[]
          install_preference?: string | null
          intake_session_id?: string | null
          intent?: string | null
          invoiced_amount_cents?: number | null
          is_test?: boolean
          is_urgent?: boolean
          job_type?: string
          last_customer_message_at?: string | null
          last_customer_message_estimated?: boolean
          next_step_at?: string | null
          next_step_kind?: Database["public"]["Enums"]["lead_step_kind"] | null
          outcome?: Database["public"]["Enums"]["lead_outcome"] | null
          outcome_at?: string | null
          outcome_note?: string | null
          postal_code?: string | null
          price_cents?: number
          price_status?: string
          pricing_note?: string | null
          pricing_type?: Database["public"]["Enums"]["enum_pricing_type"]
          priority_message_id?: number | null
          priority_sent_at?: string | null
          public_released_at?: string | null
          qualification_note?: string | null
          qualified_at?: string | null
          qualified_by?: string | null
          quote_base_price_cents?: number | null
          quote_kind?: string | null
          quote_options?: Json | null
          quote_package?: string | null
          ref_number?: number
          reminder_sent_at?: string | null
          review_closed_at?: string | null
          review_rating?: number | null
          review_requested_at?: string | null
          review_sent_at?: string | null
          reviewed_at?: string | null
          schedule_prompt_at?: string | null
          schedule_prompt_count?: number
          scheduled_at?: string | null
          scheduled_slot?: string | null
          service?: string | null
          source?: string
          source_page?: string | null
          source_path?: string | null
          status?: string
          telegram_message_id?: number | null
          updated_at?: string
          wbraid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_claimed_by_fkey"
            columns: ["claimed_by"]
            isOneToOne: false
            referencedRelation: "contractors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_duplicate_of_id_fkey"
            columns: ["duplicate_of_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_outbox: {
        Row: {
          attempts: number
          created_at: string
          delivery_token: string | null
          id: string
          kind: string
          last_error: string | null
          lease_until: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          quote_request_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          delivery_token?: string | null
          id?: string
          kind: string
          last_error?: string | null
          lease_until?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          quote_request_id: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivery_token?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          lease_until?: string | null
          next_attempt_at?: string
          payload?: NonNullable<Json>
          quote_request_id?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_outbox_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: false
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_events: {
        Row: {
          actor_id: string | null
          created_at: string
          data: NonNullable<Json>
          event: string
          id: string
          quote_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          event: string
          id?: string
          quote_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          event?: string
          id?: string
          quote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_events_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          catalog_item_key: string | null
          catalog_unit_price_cents: number | null
          description: string | null
          id: string
          is_internal: boolean
          kind: string
          label: string
          line_total_inc_vat_cents: number
          override_reason: string | null
          qty: number
          quote_id: string
          sort: number
          unit: string
          unit_price_inc_vat_cents: number
          vat_rate_bps: number
        }
        ComputedFields: never
        Insert: {
          catalog_item_key?: string | null
          catalog_unit_price_cents?: number | null
          description?: string | null
          id?: string
          is_internal?: boolean
          kind: string
          label: string
          line_total_inc_vat_cents: number
          override_reason?: string | null
          qty?: number
          quote_id: string
          sort?: number
          unit?: string
          unit_price_inc_vat_cents: number
          vat_rate_bps?: number
        }
        Update: {
          catalog_item_key?: string | null
          catalog_unit_price_cents?: number | null
          description?: string | null
          id?: string
          is_internal?: boolean
          kind?: string
          label?: string
          line_total_inc_vat_cents?: number
          override_reason?: string | null
          qty?: number
          quote_id?: string
          sort?: number
          unit?: string
          unit_price_inc_vat_cents?: number
          vat_rate_bps?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_number_counters: {
        Row: {
          last_no: number
          year: number
        }
        ComputedFields: never
        Insert: {
          last_no?: number
          year: number
        }
        Update: {
          last_no?: number
          year?: number
        }
        Relationships: []
      }
      quote_request_assessment_events: {
        Row: {
          actor_id: string | null
          assessment_id: string
          created_at: string
          event_type: string
          field: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
          quote_request_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          assessment_id: string
          created_at?: string
          event_type: string
          field?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          quote_request_id: string
          reason?: string | null
        }
        Update: {
          actor_id?: string | null
          assessment_id?: string
          created_at?: string
          event_type?: string
          field?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          quote_request_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_request_assessment_events_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "quote_request_assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_request_assessments: {
        Row: {
          amount_ex_vat_cents: number | null
          assessment_status: string
          assigned_to: string | null
          availability_confirmed_at: string | null
          availability_confirmed_by: string | null
          catalog_version: string | null
          checklist: NonNullable<Json>
          created_at: string
          created_by: string | null
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          id: string
          internal_notes: string | null
          lead_id: string | null
          missing_info: string[]
          price_rule_id: string | null
          price_snapshot: Json | null
          priority_requested: boolean
          quote_request_id: string
          safety_flags: string[]
          service_id: string
          updated_at: string
          version: number
          work_items: string[]
        }
        ComputedFields: never
        Insert: {
          amount_ex_vat_cents?: number | null
          assessment_status?: string
          assigned_to?: string | null
          availability_confirmed_at?: string | null
          availability_confirmed_by?: string | null
          catalog_version?: string | null
          checklist?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          id?: string
          internal_notes?: string | null
          lead_id?: string | null
          missing_info?: string[]
          price_rule_id?: string | null
          price_snapshot?: Json | null
          priority_requested?: boolean
          quote_request_id: string
          safety_flags?: string[]
          service_id?: string
          updated_at?: string
          version?: number
          work_items?: string[]
        }
        Update: {
          amount_ex_vat_cents?: number | null
          assessment_status?: string
          assigned_to?: string | null
          availability_confirmed_at?: string | null
          availability_confirmed_by?: string | null
          catalog_version?: string | null
          checklist?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          id?: string
          internal_notes?: string | null
          lead_id?: string | null
          missing_info?: string[]
          price_rule_id?: string | null
          price_snapshot?: Json | null
          priority_requested?: boolean
          quote_request_id?: string
          safety_flags?: string[]
          service_id?: string
          updated_at?: string
          version?: number
          work_items?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "quote_request_assessments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_request_assessments_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: true
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_request_attachments: {
        Row: {
          attachment_id: string
          category: string
          content_hash: string | null
          created_at: string
          draft_id: string
          error_code: string | null
          id: string
          info_request_id: string | null
          mime_type: string
          original_filename: string
          quote_request_id: string | null
          retention_expires_at: string | null
          sanitization_status: string
          size_bytes: number
          status: string
          storage_bucket: string
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_id: string
          category: string
          content_hash?: string | null
          created_at?: string
          draft_id: string
          error_code?: string | null
          id?: string
          info_request_id?: string | null
          mime_type: string
          original_filename: string
          quote_request_id?: string | null
          retention_expires_at?: string | null
          sanitization_status?: string
          size_bytes: number
          status?: string
          storage_bucket?: string
          storage_path: string
          updated_at?: string
        }
        Update: {
          attachment_id?: string
          category?: string
          content_hash?: string | null
          created_at?: string
          draft_id?: string
          error_code?: string | null
          id?: string
          info_request_id?: string | null
          mime_type?: string
          original_filename?: string
          quote_request_id?: string | null
          retention_expires_at?: string | null
          sanitization_status?: string
          size_bytes?: number
          status?: string
          storage_bucket?: string
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_request_attachments_info_request_id_fkey"
            columns: ["info_request_id"]
            isOneToOne: false
            referencedRelation: "quote_request_info_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_request_attachments_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: false
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_request_info_requests: {
        Row: {
          answers: Json | null
          assessment_id: string | null
          callback_requested: boolean
          callback_requested_at: string | null
          created_at: string
          created_by: string | null
          customer_note: string | null
          draft_answers: NonNullable<Json>
          draft_revision: number
          expires_at: string
          extra_question: string | null
          id: string
          idempotency_key: string | null
          items: string[]
          language: string
          opened_at: string | null
          quote_request_id: string
          reported_missing: NonNullable<Json>
          revision: number
          status: string
          submitted_at: string | null
          superseded_by: string | null
          token_hash: string | null
          token_version: number
          updated_at: string
          withdrawn_at: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: Json | null
          assessment_id?: string | null
          callback_requested?: boolean
          callback_requested_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_note?: string | null
          draft_answers?: NonNullable<Json>
          draft_revision?: number
          expires_at: string
          extra_question?: string | null
          id?: string
          idempotency_key?: string | null
          items?: string[]
          language?: string
          opened_at?: string | null
          quote_request_id: string
          reported_missing?: NonNullable<Json>
          revision?: number
          status?: string
          submitted_at?: string | null
          superseded_by?: string | null
          token_hash?: string | null
          token_version?: number
          updated_at?: string
          withdrawn_at?: string | null
        }
        Update: {
          answers?: Json | null
          assessment_id?: string | null
          callback_requested?: boolean
          callback_requested_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_note?: string | null
          draft_answers?: NonNullable<Json>
          draft_revision?: number
          expires_at?: string
          extra_question?: string | null
          id?: string
          idempotency_key?: string | null
          items?: string[]
          language?: string
          opened_at?: string | null
          quote_request_id?: string
          reported_missing?: NonNullable<Json>
          revision?: number
          status?: string
          submitted_at?: string | null
          superseded_by?: string | null
          token_hash?: string | null
          token_version?: number
          updated_at?: string
          withdrawn_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_request_info_requests_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "quote_request_assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_request_info_requests_quote_request_id_fkey"
            columns: ["quote_request_id"]
            isOneToOne: false
            referencedRelation: "quote_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_request_info_requests_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "quote_request_info_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_request_info_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          info_request_id: string
          revoked_at: string | null
          session_hash: string
          token_version: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          info_request_id: string
          revoked_at?: string | null
          session_hash: string
          token_version?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          info_request_id?: string
          revoked_at?: string | null
          session_hash?: string
          token_version?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_request_info_sessions_info_request_id_fkey"
            columns: ["info_request_id"]
            isOneToOne: false
            referencedRelation: "quote_request_info_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_requests: {
        Row: {
          ad_consent_ad_user_data: string | null
          ad_visitor_hash: string | null
          appointment_date: string | null
          appointment_note: string | null
          appointment_slot: string | null
          attachment_paths: string[]
          booking_intent: string | null
          booking_route: string | null
          booking_service: string | null
          catalog_version: string | null
          city: string | null
          created_at: string
          email: string | null
          gbraid: string | null
          gclid: string | null
          house_number: string | null
          id: string
          idempotency_key: string | null
          ip_hash: string | null
          is_test: boolean
          job_type: string
          locale: string
          message: string | null
          name: string
          notification_status: string
          phone: string
          postal_area: string | null
          postal_code: string | null
          price_snapshot: Json | null
          price_status: string | null
          price_total_cents: number | null
          request_hash: string | null
          service_answers: NonNullable<Json>
          source_path: string | null
          status: string
          street: string | null
          user_agent: string | null
          wbraid: string | null
        }
        ComputedFields: never
        Insert: {
          ad_consent_ad_user_data?: string | null
          ad_visitor_hash?: string | null
          appointment_date?: string | null
          appointment_note?: string | null
          appointment_slot?: string | null
          attachment_paths?: string[]
          booking_intent?: string | null
          booking_route?: string | null
          booking_service?: string | null
          catalog_version?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          gbraid?: string | null
          gclid?: string | null
          house_number?: string | null
          id?: string
          idempotency_key?: string | null
          ip_hash?: string | null
          is_test?: boolean
          job_type: string
          locale?: string
          message?: string | null
          name: string
          notification_status?: string
          phone: string
          postal_area?: string | null
          postal_code?: string | null
          price_snapshot?: Json | null
          price_status?: string | null
          price_total_cents?: number | null
          request_hash?: string | null
          service_answers?: NonNullable<Json>
          source_path?: string | null
          status?: string
          street?: string | null
          user_agent?: string | null
          wbraid?: string | null
        }
        Update: {
          ad_consent_ad_user_data?: string | null
          ad_visitor_hash?: string | null
          appointment_date?: string | null
          appointment_note?: string | null
          appointment_slot?: string | null
          attachment_paths?: string[]
          booking_intent?: string | null
          booking_route?: string | null
          booking_service?: string | null
          catalog_version?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          gbraid?: string | null
          gclid?: string | null
          house_number?: string | null
          id?: string
          idempotency_key?: string | null
          ip_hash?: string | null
          is_test?: boolean
          job_type?: string
          locale?: string
          message?: string | null
          name?: string
          notification_status?: string
          phone?: string
          postal_area?: string | null
          postal_code?: string | null
          price_snapshot?: Json | null
          price_status?: string | null
          price_total_cents?: number | null
          request_hash?: string | null
          service_answers?: NonNullable<Json>
          source_path?: string | null
          status?: string
          street?: string | null
          user_agent?: string | null
          wbraid?: string | null
        }
        Relationships: []
      }
      quotes: {
        Row: {
          accepted_at: string | null
          business_snapshot: NonNullable<Json>
          catalog_version_id: string | null
          created_at: string
          created_by: string | null
          customer_note: string | null
          customer_snapshot: NonNullable<Json>
          declined_at: string | null
          finalized_at: string | null
          finalized_by: string | null
          id: string
          internal_note: string | null
          is_test: boolean
          language: string
          lead_id: string
          parent_quote_id: string | null
          quote_number: string | null
          revision: number
          sent_at: string | null
          service_id: string
          status: string
          subtotal_ex_vat_cents: number
          total_inc_vat_cents: number
          updated_at: string
          valid_until: string | null
          vat_cents: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          business_snapshot?: NonNullable<Json>
          catalog_version_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_note?: string | null
          customer_snapshot?: NonNullable<Json>
          declined_at?: string | null
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          internal_note?: string | null
          is_test?: boolean
          language?: string
          lead_id: string
          parent_quote_id?: string | null
          quote_number?: string | null
          revision?: number
          sent_at?: string | null
          service_id: string
          status?: string
          subtotal_ex_vat_cents?: number
          total_inc_vat_cents?: number
          updated_at?: string
          valid_until?: string | null
          vat_cents?: number
        }
        Update: {
          accepted_at?: string | null
          business_snapshot?: NonNullable<Json>
          catalog_version_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_note?: string | null
          customer_snapshot?: NonNullable<Json>
          declined_at?: string | null
          finalized_at?: string | null
          finalized_by?: string | null
          id?: string
          internal_note?: string | null
          is_test?: boolean
          language?: string
          lead_id?: string
          parent_quote_id?: string | null
          quote_number?: string | null
          revision?: number
          sent_at?: string | null
          service_id?: string
          status?: string
          subtotal_ex_vat_cents?: number
          total_inc_vat_cents?: number
          updated_at?: string
          valid_until?: string | null
          vat_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotes_catalog_version_id_fkey"
            columns: ["catalog_version_id"]
            isOneToOne: false
            referencedRelation: "catalog_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_parent_quote_id_fkey"
            columns: ["parent_quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      rank_snapshots: {
        Row: {
          captured_at: string
          clicks: number
          ctr: number
          id: string
          impressions: number
          keyword: string
          position: number | null
          top_page: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          clicks?: number
          ctr?: number
          id?: string
          impressions?: number
          keyword: string
          position?: number | null
          top_page?: string | null
          week_start: string
        }
        Update: {
          captured_at?: string
          clicks?: number
          ctr?: number
          id?: string
          impressions?: number
          keyword?: string
          position?: number | null
          top_page?: string | null
          week_start?: string
        }
        Relationships: []
      }
      stap_gebeurtenissen: {
        Row: {
          apparaat: string | null
          formulier: string
          herkomst: string | null
          id: string
          ontvangen_op: string
          pad: string
          poging: string
          seconden: number
          soort: string
          stap: string
          taal: string
          versie: string
          volgnummer: number
        }
        ComputedFields: never
        Insert: {
          apparaat?: string | null
          formulier: string
          herkomst?: string | null
          id: string
          ontvangen_op?: string
          pad: string
          poging: string
          seconden: number
          soort: string
          stap: string
          taal: string
          versie: string
          volgnummer: number
        }
        Update: {
          apparaat?: string | null
          formulier?: string
          herkomst?: string | null
          id?: string
          ontvangen_op?: string
          pad?: string
          poging?: string
          seconden?: number
          soort?: string
          stap?: string
          taal?: string
          versie?: string
          volgnummer?: number
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_contractor_balance: {
        Args: { _amount_cents: number; _contractor_id: string; _note: string }
        Returns: number
      }
      admin_assign_lead: {
        Args: {
          _allow_owner_change: boolean
          _charge_new: boolean
          _contractor_id: string
          _expected_owner: string
          _lead_id: string
          _reason: string
          _refund_previous: boolean
        }
        Returns: Json
      }
      admin_release_lead: {
        Args: {
          _expected_owner: string
          _lead_id: string
          _reason: string
          _refund_previous: boolean
        }
        Returns: Json
      }
      ads_claim_v2: {
        Args: {
          p_action: string
          p_attempts: number
          p_id: string
          p_next_attempt: string
          p_status: string
        }
        Returns: Json
      }
      ads_consent_apply_v2: {
        Args: {
          p_ad_storage: string
          p_ad_user_data: string
          p_origin: string
          p_seq: number
          p_token_hash: string
          p_version: number
        }
        Returns: Json
      }
      ads_consent_subject_v2: {
        Args: { p_token_hash: string; p_visitor_hash: string }
        Returns: Json
      }
      append_lead_photos: {
        Args: { _lead_id: string; _paths: string[] }
        Returns: {
          acquisition_channel: string | null
          ad_click_evidence: string | null
          ad_click_evidence_detail: string | null
          ad_click_linked_at: string | null
          ad_click_linked_by: string | null
          ad_consent_ad_user_data: string | null
          address: string | null
          ads_conversion_value_cents: number | null
          ads_upload_error: string | null
          ads_upload_status: string | null
          ads_uploaded_at: string | null
          agreed_price_details: string | null
          city: string | null
          claimed_at: string | null
          claimed_by: string | null
          consent_ticket_id: string | null
          consent_visitor_hash: string | null
          contact_attempts: number
          created_at: string
          customer_email: string | null
          customer_first_contact_at: string | null
          customer_language: string | null
          customer_name: string
          customer_phone: string
          customer_price_cents: number | null
          description: string | null
          dispatched_at: string | null
          disqualification_reason: string | null
          disqualified_at: string | null
          duplicate_of_id: string | null
          escalated_at: string | null
          escalation_attempts: number
          escalation_claimed_at: string | null
          escalation_minutes: number | null
          external_ref: string | null
          first_contact_at: string | null
          gbraid: string | null
          gclid: string | null
          id: string
          idempotency_key: string | null
          image_urls: string[]
          install_preference: string | null
          intake_session_id: string | null
          intent: string | null
          invoiced_amount_cents: number | null
          is_test: boolean
          is_urgent: boolean
          job_type: string
          last_customer_message_at: string | null
          last_customer_message_estimated: boolean
          next_step_at: string | null
          next_step_kind: Database["public"]["Enums"]["lead_step_kind"] | null
          outcome: Database["public"]["Enums"]["lead_outcome"] | null
          outcome_at: string | null
          outcome_note: string | null
          postal_code: string | null
          price_cents: number
          price_status: string
          pricing_note: string | null
          pricing_type: Database["public"]["Enums"]["enum_pricing_type"]
          priority_message_id: number | null
          priority_sent_at: string | null
          public_released_at: string | null
          qualification_note: string | null
          qualified_at: string | null
          qualified_by: string | null
          quote_base_price_cents: number | null
          quote_kind: string | null
          quote_options: Json | null
          quote_package: string | null
          ref_number: number
          reminder_sent_at: string | null
          review_closed_at: string | null
          review_rating: number | null
          review_requested_at: string | null
          review_sent_at: string | null
          reviewed_at: string | null
          schedule_prompt_at: string | null
          schedule_prompt_count: number
          scheduled_at: string | null
          scheduled_slot: string | null
          service: string | null
          source: string
          source_page: string | null
          source_path: string | null
          status: string
          telegram_message_id: number | null
          updated_at: string
          wbraid: string | null
        }
        SetofOptions: {
          from: "*"
          to: "leads"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      approve_review_bonus: {
        Args: { _amount_cents: number; _lead_id: string; _rating?: number }
        Returns: Json
      }
      booking_balances: { Args: { _emails: string[] }; Returns: Json }
      booking_charge: {
        Args: {
          _amount_cents: number
          _email: string
          _key: string
          _reference: string
        }
        Returns: Json
      }
      booking_office_balance: { Args: { _request: Json }; Returns: Json }
      booking_reverse: {
        Args: { _key: string; _reference: string }
        Returns: Json
      }
      claim_lead: {
        Args: { _lead_id: string; _telegram_user_id: number }
        Returns: Json
      }
      credit_contractor_topup: {
        Args: {
          _amount_cents: number
          _contractor_id: string
          _payment_ref: string
        }
        Returns: Json
      }
      enqueue_lead_escalation_check: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      enqueue_lead_reminder_check: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      enqueue_notification_retry: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      finalize_quote: { Args: { _quote_id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_planned_lead: {
        Args: { _is_urgent: boolean; _job_type: string }
        Returns: boolean
      }
      publish_catalog_version: { Args: { _version_id: string }; Returns: Json }
      report_lead_spam: {
        Args: {
          _lead_id: string
          _reporter_name: string
          _telegram_user_id: number
        }
        Returns: Json
      }
      reserve_lead_deliveries: {
        Args: { _limit: number }
        Returns: {
          attempts: number
          contractor_id: string
          created_at: string
          last_error: string | null
          lead_id: string
          lease_until: string | null
          next_attempt_at: string
          sent_at: string | null
          status: string
          telegram_message_id: number | null
          telegram_user_id: number | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "lead_deliveries"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reserve_lead_escalations: {
        Args: { _limit?: number }
        Returns: {
          acquisition_channel: string | null
          ad_click_evidence: string | null
          ad_click_evidence_detail: string | null
          ad_click_linked_at: string | null
          ad_click_linked_by: string | null
          ad_consent_ad_user_data: string | null
          address: string | null
          ads_conversion_value_cents: number | null
          ads_upload_error: string | null
          ads_upload_status: string | null
          ads_uploaded_at: string | null
          agreed_price_details: string | null
          city: string | null
          claimed_at: string | null
          claimed_by: string | null
          consent_ticket_id: string | null
          consent_visitor_hash: string | null
          contact_attempts: number
          created_at: string
          customer_email: string | null
          customer_first_contact_at: string | null
          customer_language: string | null
          customer_name: string
          customer_phone: string
          customer_price_cents: number | null
          description: string | null
          dispatched_at: string | null
          disqualification_reason: string | null
          disqualified_at: string | null
          duplicate_of_id: string | null
          escalated_at: string | null
          escalation_attempts: number
          escalation_claimed_at: string | null
          escalation_minutes: number | null
          external_ref: string | null
          first_contact_at: string | null
          gbraid: string | null
          gclid: string | null
          id: string
          idempotency_key: string | null
          image_urls: string[]
          install_preference: string | null
          intake_session_id: string | null
          intent: string | null
          invoiced_amount_cents: number | null
          is_test: boolean
          is_urgent: boolean
          job_type: string
          last_customer_message_at: string | null
          last_customer_message_estimated: boolean
          next_step_at: string | null
          next_step_kind: Database["public"]["Enums"]["lead_step_kind"] | null
          outcome: Database["public"]["Enums"]["lead_outcome"] | null
          outcome_at: string | null
          outcome_note: string | null
          postal_code: string | null
          price_cents: number
          price_status: string
          pricing_note: string | null
          pricing_type: Database["public"]["Enums"]["enum_pricing_type"]
          priority_message_id: number | null
          priority_sent_at: string | null
          public_released_at: string | null
          qualification_note: string | null
          qualified_at: string | null
          qualified_by: string | null
          quote_base_price_cents: number | null
          quote_kind: string | null
          quote_options: Json | null
          quote_package: string | null
          ref_number: number
          reminder_sent_at: string | null
          review_closed_at: string | null
          review_rating: number | null
          review_requested_at: string | null
          review_sent_at: string | null
          reviewed_at: string | null
          schedule_prompt_at: string | null
          schedule_prompt_count: number
          scheduled_at: string | null
          scheduled_slot: string | null
          service: string | null
          source: string
          source_page: string | null
          source_path: string | null
          status: string
          telegram_message_id: number | null
          updated_at: string
          wbraid: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "leads"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reserve_notifications: {
        Args: { _limit: number; _quote_request_id?: string }
        Returns: {
          attempts: number
          created_at: string
          delivery_token: string | null
          id: string
          kind: string
          last_error: string | null
          lease_until: string | null
          next_attempt_at: string
          payload: NonNullable<Json>
          quote_request_id: string
          sent_at: string | null
          status: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notification_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      reserve_overdue_lead_reminders: {
        Args: Record<PropertyKey, never>
        Returns: {
          dispatched_at: string
          lead_id: string
        }[]
      }
      reserve_schedule_prompts: {
        Args: { _limit?: number }
        Returns: {
          acquisition_channel: string | null
          ad_click_evidence: string | null
          ad_click_evidence_detail: string | null
          ad_click_linked_at: string | null
          ad_click_linked_by: string | null
          ad_consent_ad_user_data: string | null
          address: string | null
          ads_conversion_value_cents: number | null
          ads_upload_error: string | null
          ads_upload_status: string | null
          ads_uploaded_at: string | null
          agreed_price_details: string | null
          city: string | null
          claimed_at: string | null
          claimed_by: string | null
          consent_ticket_id: string | null
          consent_visitor_hash: string | null
          contact_attempts: number
          created_at: string
          customer_email: string | null
          customer_first_contact_at: string | null
          customer_language: string | null
          customer_name: string
          customer_phone: string
          customer_price_cents: number | null
          description: string | null
          dispatched_at: string | null
          disqualification_reason: string | null
          disqualified_at: string | null
          duplicate_of_id: string | null
          escalated_at: string | null
          escalation_attempts: number
          escalation_claimed_at: string | null
          escalation_minutes: number | null
          external_ref: string | null
          first_contact_at: string | null
          gbraid: string | null
          gclid: string | null
          id: string
          idempotency_key: string | null
          image_urls: string[]
          install_preference: string | null
          intake_session_id: string | null
          intent: string | null
          invoiced_amount_cents: number | null
          is_test: boolean
          is_urgent: boolean
          job_type: string
          last_customer_message_at: string | null
          last_customer_message_estimated: boolean
          next_step_at: string | null
          next_step_kind: Database["public"]["Enums"]["lead_step_kind"] | null
          outcome: Database["public"]["Enums"]["lead_outcome"] | null
          outcome_at: string | null
          outcome_note: string | null
          postal_code: string | null
          price_cents: number
          price_status: string
          pricing_note: string | null
          pricing_type: Database["public"]["Enums"]["enum_pricing_type"]
          priority_message_id: number | null
          priority_sent_at: string | null
          public_released_at: string | null
          qualification_note: string | null
          qualified_at: string | null
          qualified_by: string | null
          quote_base_price_cents: number | null
          quote_kind: string | null
          quote_options: Json | null
          quote_package: string | null
          ref_number: number
          reminder_sent_at: string | null
          review_closed_at: string | null
          review_rating: number | null
          review_requested_at: string | null
          review_sent_at: string | null
          reviewed_at: string | null
          schedule_prompt_at: string | null
          schedule_prompt_count: number
          scheduled_at: string | null
          scheduled_slot: string | null
          service: string | null
          source: string
          source_page: string | null
          source_path: string | null
          status: string
          telegram_message_id: number | null
          updated_at: string
          wbraid: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "leads"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      stappen_opschonen: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      stappen_overzicht: {
        Args: { _tot: string; _vanaf: string }
        Returns: Json
      }
      submit_info_request: {
        Args: {
          _answers: Json
          _attachment_ids: string[]
          _idempotency_key: string
          _info_request_id: string
          _reported_missing: Json
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "user"
      enum_lead_source:
        | "website"
        | "phone_manual"
        | "whatsapp_manual"
        | "referral"
      enum_lead_status:
        | "new"
        | "dispatched"
        | "claimed"
        | "cancelled"
        | "spam_review"
        | "blocked_spam"
      enum_pricing_type: "standard" | "hourly" | "fixed"
      lead_outcome: "done" | "declined" | "no_deal" | "unreachable"
      lead_step_kind: "call" | "whatsapp" | "close"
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
      app_role: ["admin", "user"],
      enum_lead_source: [
        "website",
        "phone_manual",
        "whatsapp_manual",
        "referral",
      ],
      enum_lead_status: [
        "new",
        "dispatched",
        "claimed",
        "cancelled",
        "spam_review",
        "blocked_spam",
      ],
      enum_pricing_type: ["standard", "hourly", "fixed"],
      lead_outcome: ["done", "declined", "no_deal", "unreachable"],
      lead_step_kind: ["call", "whatsapp", "close"],
    },
  },
} as const
