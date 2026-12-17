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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      accounting_periods: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          created_at: string | null
          entity_id: string
          id: string
          is_closed: boolean | null
          period_end: string
          period_name: string
          period_start: string
        }
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string | null
          entity_id: string
          id?: string
          is_closed?: boolean | null
          period_end: string
          period_name: string
          period_start: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string | null
          entity_id?: string
          id?: string
          is_closed?: boolean | null
          period_end?: string
          period_name?: string
          period_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_periods_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_log: {
        Row: {
          action_type: string
          admin_email: string | null
          admin_user_id: string | null
          created_at: string
          id: number
          ip_address: string | null
          metadata: Json | null
          reason: string | null
          target_transaction_id: string | null
        }
        Insert: {
          action_type: string
          admin_email?: string | null
          admin_user_id?: string | null
          created_at?: string
          id?: number
          ip_address?: string | null
          metadata?: Json | null
          reason?: string | null
          target_transaction_id?: string | null
        }
        Update: {
          action_type?: string
          admin_email?: string | null
          admin_user_id?: string | null
          created_at?: string
          id?: number
          ip_address?: string | null
          metadata?: Json | null
          reason?: string | null
          target_transaction_id?: string | null
        }
        Relationships: []
      }
      affiliate_commissions: {
        Row: {
          amount: number
          available_at: string | null
          beneficiary_id: string
          created_at: string | null
          id: string
          level: number
          paid_at: string | null
          payment_id: string
          rate: number
          sponsor_id: string
          status: Database["public"]["Enums"]["commission_status"]
        }
        Insert: {
          amount: number
          available_at?: string | null
          beneficiary_id: string
          created_at?: string | null
          id?: string
          level: number
          paid_at?: string | null
          payment_id: string
          rate: number
          sponsor_id: string
          status?: Database["public"]["Enums"]["commission_status"]
        }
        Update: {
          amount?: number
          available_at?: string | null
          beneficiary_id?: string
          created_at?: string | null
          id?: string
          level?: number
          paid_at?: string | null
          payment_id?: string
          rate?: number
          sponsor_id?: string
          status?: Database["public"]["Enums"]["commission_status"]
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_commissions_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_commissions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_commissions_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          account_code: string
          account_name: string
          account_type: Database["public"]["Enums"]["account_type"]
          allow_posting: boolean | null
          category: string | null
          created_at: string | null
          description: string | null
          entity_id: string
          id: string
          is_active: boolean | null
          parent_id: string | null
          system_account: boolean | null
          updated_at: string | null
        }
        Insert: {
          account_code: string
          account_name: string
          account_type: Database["public"]["Enums"]["account_type"]
          allow_posting?: boolean | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          entity_id: string
          id?: string
          is_active?: boolean | null
          parent_id?: string | null
          system_account?: boolean | null
          updated_at?: string | null
        }
        Update: {
          account_code?: string
          account_name?: string
          account_type?: Database["public"]["Enums"]["account_type"]
          allow_posting?: boolean | null
          category?: string | null
          created_at?: string | null
          description?: string | null
          entity_id?: string
          id?: string
          is_active?: boolean | null
          parent_id?: string | null
          system_account?: boolean | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chart_of_accounts_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chart_of_accounts_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      entities: {
        Row: {
          base_currency: string | null
          country_code: string | null
          created_at: string | null
          entity_type: Database["public"]["Enums"]["entity_type"]
          id: string
          is_active: boolean | null
          legal_name: string
          name: string
          parent_entity_id: string | null
          service_fee_percent: number
          updated_at: string | null
        }
        Insert: {
          base_currency?: string | null
          country_code?: string | null
          created_at?: string | null
          entity_type?: Database["public"]["Enums"]["entity_type"]
          id?: string
          is_active?: boolean | null
          legal_name: string
          name: string
          parent_entity_id?: string | null
          service_fee_percent?: number
          updated_at?: string | null
        }
        Update: {
          base_currency?: string | null
          country_code?: string | null
          created_at?: string | null
          entity_type?: Database["public"]["Enums"]["entity_type"]
          id?: string
          is_active?: boolean | null
          legal_name?: string
          name?: string
          parent_entity_id?: string | null
          service_fee_percent?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entities_parent_entity_id_fkey"
            columns: ["parent_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          approved_by: string | null
          created_at: string | null
          created_by: string
          description: string
          entity_id: string
          entry_date: string
          entry_number: string
          id: string
          posted_at: string | null
          reversed_entry_id: string | null
          source_id: string | null
          source_type: string | null
          status: Database["public"]["Enums"]["entry_status"]
          total_credit: number
          total_debit: number
          updated_at: string | null
        }
        Insert: {
          approved_by?: string | null
          created_at?: string | null
          created_by: string
          description: string
          entity_id: string
          entry_date?: string
          entry_number: string
          id?: string
          posted_at?: string | null
          reversed_entry_id?: string | null
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["entry_status"]
          total_credit?: number
          total_debit?: number
          updated_at?: string | null
        }
        Update: {
          approved_by?: string | null
          created_at?: string | null
          created_by?: string
          description?: string
          entity_id?: string
          entry_date?: string
          entry_number?: string
          id?: string
          posted_at?: string | null
          reversed_entry_id?: string | null
          source_id?: string | null
          source_type?: string | null
          status?: Database["public"]["Enums"]["entry_status"]
          total_credit?: number
          total_debit?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_entries_reversed_entry_id_fkey"
            columns: ["reversed_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_lines: {
        Row: {
          account_id: string
          created_at: string | null
          credit: number
          debit: number
          description: string | null
          id: string
          journal_entry_id: string
        }
        Insert: {
          account_id: string
          created_at?: string | null
          credit?: number
          debit?: number
          description?: string | null
          id?: string
          journal_entry_id: string
        }
        Update: {
          account_id?: string
          created_at?: string | null
          credit?: number
          debit?: number
          description?: string | null
          id?: string
          journal_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_lines_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "chart_of_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_lines_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_transactions: {
        Row: {
          amount: number
          beneficiary_username: string | null
          created_at: string
          created_by: string | null
          device_fingerprint: string | null
          id: number
          ip_address: string | null
          merkle_root: string | null
          network: string | null
          order_id: string | null
          payment_type: string | null
          previous_hash: string | null
          record_hash: string | null
          server_signature: string | null
          sponsor_id: string | null
          status: string
          token_address: string | null
          token_symbol: string | null
          transaction_id: string
          transaction_type: string
          tx_hash: string | null
          user_id: string | null
          username: string | null
          wallet_address: string | null
        }
        Insert: {
          amount?: number
          beneficiary_username?: string | null
          created_at?: string
          created_by?: string | null
          device_fingerprint?: string | null
          id?: number
          ip_address?: string | null
          merkle_root?: string | null
          network?: string | null
          order_id?: string | null
          payment_type?: string | null
          previous_hash?: string | null
          record_hash?: string | null
          server_signature?: string | null
          sponsor_id?: string | null
          status?: string
          token_address?: string | null
          token_symbol?: string | null
          transaction_id: string
          transaction_type?: string
          tx_hash?: string | null
          user_id?: string | null
          username?: string | null
          wallet_address?: string | null
        }
        Update: {
          amount?: number
          beneficiary_username?: string | null
          created_at?: string
          created_by?: string | null
          device_fingerprint?: string | null
          id?: number
          ip_address?: string | null
          merkle_root?: string | null
          network?: string | null
          order_id?: string | null
          payment_type?: string | null
          previous_hash?: string | null
          record_hash?: string | null
          server_signature?: string | null
          sponsor_id?: string | null
          status?: string
          token_address?: string | null
          token_symbol?: string | null
          transaction_id?: string
          transaction_type?: string
          tx_hash?: string | null
          user_id?: string | null
          username?: string | null
          wallet_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_transactions_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_keywords: {
        Row: {
          category: string
          created_at: string | null
          id: string
          keyword: string
        }
        Insert: {
          category: string
          created_at?: string | null
          id?: string
          keyword: string
        }
        Update: {
          category?: string
          created_at?: string | null
          id?: string
          keyword?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          external_payment_id: string | null
          id: string
          is_topup: boolean | null
          payment_method: string
          payment_provider: string | null
          sponsor_id: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          external_payment_id?: string | null
          id?: string
          is_topup?: boolean | null
          payment_method: string
          payment_provider?: string | null
          sponsor_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          external_payment_id?: string | null
          id?: string
          is_topup?: boolean | null
          payment_method?: string
          payment_provider?: string | null
          sponsor_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_requests: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          payout_details: Json | null
          payout_method: string
          processed_at: string | null
          profile_id: string
          status: Database["public"]["Enums"]["payout_status"]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          payout_details?: Json | null
          payout_method?: string
          processed_at?: string | null
          profile_id: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          payout_details?: Json | null
          payout_method?: string
          processed_at?: string | null
          profile_id?: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_transactions: {
        Row: {
          created_at: string | null
          created_by: string
          description: string | null
          employee_id: string | null
          employee_name: string
          employer_tax: number
          entity_id: string
          gross_salary: number
          id: string
          journal_entry_id: string | null
          net_salary: number
          pay_date: string
          tax_withheld: number
        }
        Insert: {
          created_at?: string | null
          created_by: string
          description?: string | null
          employee_id?: string | null
          employee_name: string
          employer_tax?: number
          entity_id: string
          gross_salary: number
          id?: string
          journal_entry_id?: string | null
          net_salary: number
          pay_date: string
          tax_withheld?: number
        }
        Update: {
          created_at?: string | null
          created_by?: string
          description?: string | null
          employee_id?: string | null
          employee_name?: string
          employer_tax?: number
          entity_id?: string
          gross_salary?: number
          id?: string
          journal_entry_id?: string | null
          net_salary?: number
          pay_date?: string
          tax_withheld?: number
        }
        Relationships: [
          {
            foreignKeyName: "payroll_transactions_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_transactions_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_clients: {
        Row: {
          client_entity_id: string
          created_at: string | null
          id: string
          is_active: boolean | null
          platform_entity_id: string
          service_fee_percent: number
          updated_at: string | null
        }
        Insert: {
          client_entity_id: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          platform_entity_id: string
          service_fee_percent?: number
          updated_at?: string | null
        }
        Update: {
          client_entity_id?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          platform_entity_id?: string
          service_fee_percent?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_clients_client_entity_id_fkey"
            columns: ["client_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_clients_platform_entity_id_fkey"
            columns: ["platform_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          affiliate_balance: number | null
          country: string | null
          created_at: string | null
          display_name: string | null
          email: string | null
          id: string
          referral_code: string | null
          referred_by: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          affiliate_balance?: number | null
          country?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          referral_code?: string | null
          referred_by?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          affiliate_balance?: number | null
          country?: string | null
          created_at?: string | null
          display_name?: string | null
          email?: string | null
          id?: string
          referral_code?: string | null
          referred_by?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_recognition_log: {
        Row: {
          amount: number
          created_at: string | null
          entity_id: string
          id: string
          journal_entry_id: string | null
          recognition_date: string
          sponsor_sale_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          entity_id: string
          id?: string
          journal_entry_id?: string | null
          recognition_date: string
          sponsor_sale_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          entity_id?: string
          id?: string
          journal_entry_id?: string | null
          recognition_date?: string
          sponsor_sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "revenue_recognition_log_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_recognition_log_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "revenue_recognition_log_sponsor_sale_id_fkey"
            columns: ["sponsor_sale_id"]
            isOneToOne: false
            referencedRelation: "sponsor_sales"
            referencedColumns: ["id"]
          },
        ]
      }
      settlement_records: {
        Row: {
          amount: number
          client_entity_id: string
          created_at: string | null
          id: string
          journal_entry_id: string | null
          platform_entity_id: string
          settlement_date: string
          status: string
        }
        Insert: {
          amount: number
          client_entity_id: string
          created_at?: string | null
          id?: string
          journal_entry_id?: string | null
          platform_entity_id: string
          settlement_date?: string
          status?: string
        }
        Update: {
          amount?: number
          client_entity_id?: string
          created_at?: string | null
          id?: string
          journal_entry_id?: string | null
          platform_entity_id?: string
          settlement_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlement_records_client_entity_id_fkey"
            columns: ["client_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlement_records_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlement_records_platform_entity_id_fkey"
            columns: ["platform_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsor_sales: {
        Row: {
          affiliate_total: number | null
          client_entity_id: string
          client_journal_entry_id: string | null
          client_net: number
          client_revenue: number
          created_at: string | null
          daily_client_recognition: number | null
          daily_platform_recognition: number | null
          days_recognized: number | null
          founding_member_share: number | null
          fully_recognized: boolean | null
          gross_amount: number
          id: string
          payment_id: string | null
          platform_entity_id: string
          platform_fee: number
          platform_journal_entry_id: string | null
          recognition_end_date: string
          recognition_start_date: string
          sale_date: string
          sponsor_id: string | null
          updated_at: string | null
        }
        Insert: {
          affiliate_total?: number | null
          client_entity_id: string
          client_journal_entry_id?: string | null
          client_net: number
          client_revenue: number
          created_at?: string | null
          daily_client_recognition?: number | null
          daily_platform_recognition?: number | null
          days_recognized?: number | null
          founding_member_share?: number | null
          fully_recognized?: boolean | null
          gross_amount: number
          id?: string
          payment_id?: string | null
          platform_entity_id: string
          platform_fee: number
          platform_journal_entry_id?: string | null
          recognition_end_date: string
          recognition_start_date?: string
          sale_date?: string
          sponsor_id?: string | null
          updated_at?: string | null
        }
        Update: {
          affiliate_total?: number | null
          client_entity_id?: string
          client_journal_entry_id?: string | null
          client_net?: number
          client_revenue?: number
          created_at?: string | null
          daily_client_recognition?: number | null
          daily_platform_recognition?: number | null
          days_recognized?: number | null
          founding_member_share?: number | null
          fully_recognized?: boolean | null
          gross_amount?: number
          id?: string
          payment_id?: string | null
          platform_entity_id?: string
          platform_fee?: number
          platform_journal_entry_id?: string | null
          recognition_end_date?: string
          recognition_start_date?: string
          sale_date?: string
          sponsor_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sponsor_sales_client_entity_id_fkey"
            columns: ["client_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_sales_client_journal_entry_id_fkey"
            columns: ["client_journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_sales_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_sales_platform_entity_id_fkey"
            columns: ["platform_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_sales_platform_journal_entry_id_fkey"
            columns: ["platform_journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sponsor_sales_sponsor_id_fkey"
            columns: ["sponsor_id"]
            isOneToOne: false
            referencedRelation: "sponsors"
            referencedColumns: ["id"]
          },
        ]
      }
      sponsors: {
        Row: {
          archived_at: string | null
          business_name: string
          created_at: string | null
          expires_at: string | null
          external_link: string | null
          id: string
          image_url: string
          is_animated: boolean | null
          link_last_scanned_at: string | null
          link_scan_status: string | null
          payment_tier: Database["public"]["Enums"]["payment_tier"]
          rejection_reason: string | null
          starts_at: string | null
          status: Database["public"]["Enums"]["sponsor_status"]
          target_country: string
          total_paid: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          business_name: string
          created_at?: string | null
          expires_at?: string | null
          external_link?: string | null
          id?: string
          image_url: string
          is_animated?: boolean | null
          link_last_scanned_at?: string | null
          link_scan_status?: string | null
          payment_tier?: Database["public"]["Enums"]["payment_tier"]
          rejection_reason?: string | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["sponsor_status"]
          target_country?: string
          total_paid?: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          archived_at?: string | null
          business_name?: string
          created_at?: string | null
          expires_at?: string | null
          external_link?: string | null
          id?: string
          image_url?: string
          is_animated?: boolean | null
          link_last_scanned_at?: string | null
          link_scan_status?: string | null
          payment_tier?: Database["public"]["Enums"]["payment_tier"]
          rejection_reason?: string | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["sponsor_status"]
          target_country?: string
          total_paid?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      vendor_invoices: {
        Row: {
          amount: number
          created_at: string | null
          created_by: string
          currency: string | null
          description: string | null
          due_date: string
          entity_id: string
          id: string
          invoice_date: string
          invoice_number: string
          journal_entry_id: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          updated_at: string | null
          vendor_name: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          created_by: string
          currency?: string | null
          description?: string | null
          due_date: string
          entity_id: string
          id?: string
          invoice_date: string
          invoice_number: string
          journal_entry_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          updated_at?: string | null
          vendor_name: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          created_by?: string
          currency?: string | null
          description?: string | null
          due_date?: string
          entity_id?: string
          id?: string
          invoice_date?: string
          invoice_number?: string
          journal_entry_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          updated_at?: string | null
          vendor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendor_invoices_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendor_invoices_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      compute_payment_tier: {
        Args: { amount: number }
        Returns: Database["public"]["Enums"]["payment_tier"]
      }
      get_affiliate_chain: {
        Args: { p_user_id: string }
        Returns: {
          level: number
          profile_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      account_type:
        | "asset"
        | "liability"
        | "equity"
        | "revenue"
        | "cost_of_revenue"
        | "expense"
      app_role: "admin" | "moderator" | "user"
      commission_status: "pending" | "held" | "available" | "paid"
      entity_type: "platform" | "client"
      entry_status: "draft" | "submitted" | "approved" | "posted" | "reversed"
      invoice_status: "pending" | "approved" | "paid" | "cancelled"
      payment_tier: "xs" | "sm" | "md" | "lg" | "xl"
      payout_status: "pending" | "processing" | "completed" | "rejected"
      sponsor_status: "pending" | "active" | "rejected" | "expired" | "archived"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      account_type: [
        "asset",
        "liability",
        "equity",
        "revenue",
        "cost_of_revenue",
        "expense",
      ],
      app_role: ["admin", "moderator", "user"],
      commission_status: ["pending", "held", "available", "paid"],
      entity_type: ["platform", "client"],
      entry_status: ["draft", "submitted", "approved", "posted", "reversed"],
      invoice_status: ["pending", "approved", "paid", "cancelled"],
      payment_tier: ["xs", "sm", "md", "lg", "xl"],
      payout_status: ["pending", "processing", "completed", "rejected"],
      sponsor_status: ["pending", "active", "rejected", "expired", "archived"],
    },
  },
} as const
