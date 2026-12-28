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
      access_event: {
        Row: {
          actor_user_id: string | null
          event: string
          from_state: string | null
          id: string
          investor_user_id: string | null
          new_row: Json | null
          occurred_at: string
          old_row: Json | null
          operation: string
          project_id: string | null
          record_id: string
          source: string
          to_state: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          event: string
          from_state?: string | null
          id?: string
          investor_user_id?: string | null
          new_row?: Json | null
          occurred_at?: string
          old_row?: Json | null
          operation: string
          project_id?: string | null
          record_id: string
          source: string
          to_state?: string | null
        }
        Update: {
          actor_user_id?: string | null
          event?: string
          from_state?: string | null
          id?: string
          investor_user_id?: string | null
          new_row?: Json | null
          occurred_at?: string
          old_row?: Json | null
          operation?: string
          project_id?: string | null
          record_id?: string
          source?: string
          to_state?: string | null
        }
        Relationships: []
      }
      access_request: {
        Row: {
          authority_affirmed: boolean | null
          authority_text: string | null
          client_signed_at: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          decline_reason:
            | Database["public"]["Enums"]["access_decline_reason"]
            | null
          developer_question: string | null
          developer_question_at: string | null
          electronic_signature_consent: boolean | null
          fee_acknowledged: boolean | null
          fee_tail_expires_at: string | null
          fee_text: string | null
          fee_version: string | null
          id: string
          introduction_logged_at: string | null
          investor_reply: string | null
          investor_reply_at: string | null
          investor_user_id: string
          nda_document_sha256: string | null
          nda_effective_at: string | null
          nda_ip: string | null
          nda_signed_at: string | null
          nda_signed_name: string | null
          nda_signed_role: string | null
          nda_user_agent: string | null
          nda_version: string | null
          note: string | null
          project_id: string
          reopen_allowed_at: string | null
          requested_at: string
          scope_granted: Database["public"]["Enums"]["access_scope"] | null
          state: Database["public"]["Enums"]["access_state"]
          status: Database["public"]["Enums"]["request_status"]
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          authority_affirmed?: boolean | null
          authority_text?: string | null
          client_signed_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          decline_reason?:
            | Database["public"]["Enums"]["access_decline_reason"]
            | null
          developer_question?: string | null
          developer_question_at?: string | null
          electronic_signature_consent?: boolean | null
          fee_acknowledged?: boolean | null
          fee_tail_expires_at?: string | null
          fee_text?: string | null
          fee_version?: string | null
          id?: string
          introduction_logged_at?: string | null
          investor_reply?: string | null
          investor_reply_at?: string | null
          investor_user_id: string
          nda_document_sha256?: string | null
          nda_effective_at?: string | null
          nda_ip?: string | null
          nda_signed_at?: string | null
          nda_signed_name?: string | null
          nda_signed_role?: string | null
          nda_user_agent?: string | null
          nda_version?: string | null
          note?: string | null
          project_id: string
          reopen_allowed_at?: string | null
          requested_at?: string
          scope_granted?: Database["public"]["Enums"]["access_scope"] | null
          state?: Database["public"]["Enums"]["access_state"]
          status?: Database["public"]["Enums"]["request_status"]
          submitted_at?: string
        }
        Update: {
          authority_affirmed?: boolean | null
          authority_text?: string | null
          client_signed_at?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          decline_reason?:
            | Database["public"]["Enums"]["access_decline_reason"]
            | null
          developer_question?: string | null
          developer_question_at?: string | null
          electronic_signature_consent?: boolean | null
          fee_acknowledged?: boolean | null
          fee_tail_expires_at?: string | null
          fee_text?: string | null
          fee_version?: string | null
          id?: string
          introduction_logged_at?: string | null
          investor_reply?: string | null
          investor_reply_at?: string | null
          investor_user_id?: string
          nda_document_sha256?: string | null
          nda_effective_at?: string | null
          nda_ip?: string | null
          nda_signed_at?: string | null
          nda_signed_name?: string | null
          nda_signed_role?: string | null
          nda_user_agent?: string | null
          nda_version?: string | null
          note?: string | null
          project_id?: string
          reopen_allowed_at?: string | null
          requested_at?: string
          scope_granted?: Database["public"]["Enums"]["access_scope"] | null
          state?: Database["public"]["Enums"]["access_state"]
          status?: Database["public"]["Enums"]["request_status"]
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_request_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      access_request_answers: {
        Row: {
          access_request_id: string
          advisers_receiving_info: string | null
          capital_source: Database["public"]["Enums"]["capital_source"] | null
          conflicts_declared: boolean
          conflicts_detail: string | null
          construction_risk_appetite:
            | Database["public"]["Enums"]["construction_risk_appetite"]
            | null
          created_at: string
          decision_process:
            | Database["public"]["Enums"]["decision_process"]
            | null
          diligence_focus: string | null
          earliest_decision_date: string | null
          entity_name: string
          entity_type:
            | Database["public"]["Enums"]["investor_entity_type"]
            | null
          id: string
          instrument_sought:
            | Database["public"]["Enums"]["instrument_sought"]
            | null
          interest_drivers: string[]
          jurisdiction: string | null
          matched_instruments: string[] | null
          regulated_status: string | null
          signatory_name: string
          signatory_role: string | null
          ticket_band: Database["public"]["Enums"]["ticket_band"]
          updated_at: string
          website: string | null
          would_lead_club: boolean
        }
        ComputedFields: never
        Insert: {
          access_request_id: string
          advisers_receiving_info?: string | null
          capital_source?: Database["public"]["Enums"]["capital_source"] | null
          conflicts_declared?: boolean
          conflicts_detail?: string | null
          construction_risk_appetite?:
            | Database["public"]["Enums"]["construction_risk_appetite"]
            | null
          created_at?: string
          decision_process?:
            | Database["public"]["Enums"]["decision_process"]
            | null
          diligence_focus?: string | null
          earliest_decision_date?: string | null
          entity_name: string
          entity_type?:
            | Database["public"]["Enums"]["investor_entity_type"]
            | null
          id?: string
          instrument_sought?:
            | Database["public"]["Enums"]["instrument_sought"]
            | null
          interest_drivers?: string[]
          jurisdiction?: string | null
          matched_instruments?: string[] | null
          regulated_status?: string | null
          signatory_name: string
          signatory_role?: string | null
          ticket_band: Database["public"]["Enums"]["ticket_band"]
          updated_at?: string
          website?: string | null
          would_lead_club?: boolean
        }
        Update: {
          access_request_id?: string
          advisers_receiving_info?: string | null
          capital_source?: Database["public"]["Enums"]["capital_source"] | null
          conflicts_declared?: boolean
          conflicts_detail?: string | null
          construction_risk_appetite?:
            | Database["public"]["Enums"]["construction_risk_appetite"]
            | null
          created_at?: string
          decision_process?:
            | Database["public"]["Enums"]["decision_process"]
            | null
          diligence_focus?: string | null
          earliest_decision_date?: string | null
          entity_name?: string
          entity_type?:
            | Database["public"]["Enums"]["investor_entity_type"]
            | null
          id?: string
          instrument_sought?:
            | Database["public"]["Enums"]["instrument_sought"]
            | null
          interest_drivers?: string[]
          jurisdiction?: string | null
          matched_instruments?: string[] | null
          regulated_status?: string | null
          signatory_name?: string
          signatory_role?: string | null
          ticket_band?: Database["public"]["Enums"]["ticket_band"]
          updated_at?: string
          website?: string | null
          would_lead_club?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "access_request_answers_access_request_id_fkey"
            columns: ["access_request_id"]
            isOneToOne: true
            referencedRelation: "access_request"
            referencedColumns: ["id"]
          },
        ]
      }
      advisor: {
        Row: {
          active: boolean
          category: Database["public"]["Enums"]["advisor_category"]
          contact_route: string | null
          countries: string[]
          created_at: string
          description: string
          id: string
          initials: string
          label: string
          languages: string[]
          listing_consent_at: string | null
          name: string
          referral_position: string | null
          services: NonNullable<Json>
          slug: string
          sort_order: number
          tags: string[]
          updated_at: string
          verified: boolean
          website: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category: Database["public"]["Enums"]["advisor_category"]
          contact_route?: string | null
          countries?: string[]
          created_at?: string
          description: string
          id?: string
          initials: string
          label: string
          languages?: string[]
          listing_consent_at?: string | null
          name: string
          referral_position?: string | null
          services?: NonNullable<Json>
          slug: string
          sort_order?: number
          tags?: string[]
          updated_at?: string
          verified?: boolean
          website?: string | null
        }
        Update: {
          active?: boolean
          category?: Database["public"]["Enums"]["advisor_category"]
          contact_route?: string | null
          countries?: string[]
          created_at?: string
          description?: string
          id?: string
          initials?: string
          label?: string
          languages?: string[]
          listing_consent_at?: string | null
          name?: string
          referral_position?: string | null
          services?: NonNullable<Json>
          slug?: string
          sort_order?: number
          tags?: string[]
          updated_at?: string
          verified?: boolean
          website?: string | null
        }
        Relationships: []
      }
      answer: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          question_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          question_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          question_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "answer_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question"
            referencedColumns: ["id"]
          },
        ]
      }
      benchmark: {
        Row: {
          central: number | null
          confidence: string
          data_year: number
          generation_class: string
          high: number | null
          id: string
          low: number | null
          metric: string
          source: string
          source_title: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          central?: number | null
          confidence: string
          data_year: number
          generation_class: string
          high?: number | null
          id?: string
          low?: number | null
          metric: string
          source: string
          source_title: string
          unit: string
          updated_at?: string
        }
        Update: {
          central?: number | null
          confidence?: string
          data_year?: number
          generation_class?: string
          high?: number | null
          id?: string
          low?: number | null
          metric?: string
          source?: string
          source_title?: string
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      bundle: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bundle_item: {
        Row: {
          added_at: string
          bundle_id: string
          project_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          bundle_id: string
          project_id: string
        }
        Update: {
          added_at?: string
          bundle_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bundle_item_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundle"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_item_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      capital_stack_item: {
        Row: {
          amount: number | null
          created_at: string
          financial_summary_id: string
          id: string
          label: string
          provider: string | null
          share_pct: number | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          financial_summary_id: string
          id?: string
          label: string
          provider?: string | null
          share_pct?: number | null
          sort_order?: number
        }
        Update: {
          amount?: number | null
          created_at?: string
          financial_summary_id?: string
          id?: string
          label?: string
          provider?: string | null
          share_pct?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "capital_stack_item_financial_summary_id_fkey"
            columns: ["financial_summary_id"]
            isOneToOne: false
            referencedRelation: "financial_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      construction_package: {
        Row: {
          as_of: string | null
          contingency_amount: number | null
          contingency_pct: number | null
          contract_type: string | null
          contract_value: number | null
          created_at: string
          epc_contractor: string | null
          epc_named_in_dataroom: boolean
          id: string
          interface_risk: string | null
          ld_cap_pct: number | null
          ld_rate: string | null
          om_contract: string | null
          permits_status: string | null
          project_id: string
          schedule_float_months: number | null
          security: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          as_of?: string | null
          contingency_amount?: number | null
          contingency_pct?: number | null
          contract_type?: string | null
          contract_value?: number | null
          created_at?: string
          epc_contractor?: string | null
          epc_named_in_dataroom?: boolean
          id?: string
          interface_risk?: string | null
          ld_cap_pct?: number | null
          ld_rate?: string | null
          om_contract?: string | null
          permits_status?: string | null
          project_id: string
          schedule_float_months?: number | null
          security?: string | null
          updated_at?: string
        }
        Update: {
          as_of?: string | null
          contingency_amount?: number | null
          contingency_pct?: number | null
          contract_type?: string | null
          contract_value?: number | null
          created_at?: string
          epc_contractor?: string | null
          epc_named_in_dataroom?: boolean
          id?: string
          interface_risk?: string | null
          ld_cap_pct?: number | null
          ld_rate?: string | null
          om_contract?: string | null
          permits_status?: string | null
          project_id?: string
          schedule_float_months?: number | null
          security?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "construction_package_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_request: {
        Row: {
          admin_question: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          introduced_at: string | null
          kind: string
          message: string
          project_id: string
          reason: string | null
          requester_id: string
          state: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          admin_question?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          introduced_at?: string | null
          kind: string
          message: string
          project_id: string
          reason?: string | null
          requester_id: string
          state?: string
          target_id: string
        }
        Update: {
          admin_question?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          introduced_at?: string | null
          kind?: string
          message?: string
          project_id?: string
          reason?: string | null
          requester_id?: string
          state?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_request_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      country_profile: {
        Row: {
          carbon_price_regime: string | null
          carbon_price_regime_confidence: string | null
          carbon_price_regime_data_year: number | null
          carbon_price_regime_source: string | null
          carbon_price_regime_source_title: string | null
          connection_obligation: string | null
          connection_obligation_confidence: string | null
          connection_obligation_data_year: number | null
          connection_obligation_source: string | null
          connection_obligation_source_title: string | null
          counterfactual_emission_factor_kg_mwh: number | null
          counterfactual_emission_factor_kg_mwh_confidence: string | null
          counterfactual_emission_factor_kg_mwh_data_year: number | null
          counterfactual_emission_factor_kg_mwh_source: string | null
          counterfactual_emission_factor_kg_mwh_source_title: string | null
          country_code: string
          dh_share_of_heat_pct: number | null
          dh_share_of_heat_pct_confidence: string | null
          dh_share_of_heat_pct_data_year: number | null
          dh_share_of_heat_pct_source: string | null
          dh_share_of_heat_pct_source_title: string | null
          grid_emission_factor_kg_mwh: number | null
          grid_emission_factor_kg_mwh_confidence: string | null
          grid_emission_factor_kg_mwh_data_year: number | null
          grid_emission_factor_kg_mwh_source: string | null
          grid_emission_factor_kg_mwh_source_title: string | null
          heat_price_regulation: string | null
          heat_price_regulation_confidence: string | null
          heat_price_regulation_data_year: number | null
          heat_price_regulation_source: string | null
          heat_price_regulation_source_title: string | null
          regulator: string | null
          regulator_confidence: string | null
          regulator_data_year: number | null
          regulator_source: string | null
          regulator_source_title: string | null
          regulatory_regime: string | null
          regulatory_regime_confidence: string | null
          regulatory_regime_data_year: number | null
          regulatory_regime_source: string | null
          regulatory_regime_source_title: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          carbon_price_regime?: string | null
          carbon_price_regime_confidence?: string | null
          carbon_price_regime_data_year?: number | null
          carbon_price_regime_source?: string | null
          carbon_price_regime_source_title?: string | null
          connection_obligation?: string | null
          connection_obligation_confidence?: string | null
          connection_obligation_data_year?: number | null
          connection_obligation_source?: string | null
          connection_obligation_source_title?: string | null
          counterfactual_emission_factor_kg_mwh?: number | null
          counterfactual_emission_factor_kg_mwh_confidence?: string | null
          counterfactual_emission_factor_kg_mwh_data_year?: number | null
          counterfactual_emission_factor_kg_mwh_source?: string | null
          counterfactual_emission_factor_kg_mwh_source_title?: string | null
          country_code: string
          dh_share_of_heat_pct?: number | null
          dh_share_of_heat_pct_confidence?: string | null
          dh_share_of_heat_pct_data_year?: number | null
          dh_share_of_heat_pct_source?: string | null
          dh_share_of_heat_pct_source_title?: string | null
          grid_emission_factor_kg_mwh?: number | null
          grid_emission_factor_kg_mwh_confidence?: string | null
          grid_emission_factor_kg_mwh_data_year?: number | null
          grid_emission_factor_kg_mwh_source?: string | null
          grid_emission_factor_kg_mwh_source_title?: string | null
          heat_price_regulation?: string | null
          heat_price_regulation_confidence?: string | null
          heat_price_regulation_data_year?: number | null
          heat_price_regulation_source?: string | null
          heat_price_regulation_source_title?: string | null
          regulator?: string | null
          regulator_confidence?: string | null
          regulator_data_year?: number | null
          regulator_source?: string | null
          regulator_source_title?: string | null
          regulatory_regime?: string | null
          regulatory_regime_confidence?: string | null
          regulatory_regime_data_year?: number | null
          regulatory_regime_source?: string | null
          regulatory_regime_source_title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          carbon_price_regime?: string | null
          carbon_price_regime_confidence?: string | null
          carbon_price_regime_data_year?: number | null
          carbon_price_regime_source?: string | null
          carbon_price_regime_source_title?: string | null
          connection_obligation?: string | null
          connection_obligation_confidence?: string | null
          connection_obligation_data_year?: number | null
          connection_obligation_source?: string | null
          connection_obligation_source_title?: string | null
          counterfactual_emission_factor_kg_mwh?: number | null
          counterfactual_emission_factor_kg_mwh_confidence?: string | null
          counterfactual_emission_factor_kg_mwh_data_year?: number | null
          counterfactual_emission_factor_kg_mwh_source?: string | null
          counterfactual_emission_factor_kg_mwh_source_title?: string | null
          country_code?: string
          dh_share_of_heat_pct?: number | null
          dh_share_of_heat_pct_confidence?: string | null
          dh_share_of_heat_pct_data_year?: number | null
          dh_share_of_heat_pct_source?: string | null
          dh_share_of_heat_pct_source_title?: string | null
          grid_emission_factor_kg_mwh?: number | null
          grid_emission_factor_kg_mwh_confidence?: string | null
          grid_emission_factor_kg_mwh_data_year?: number | null
          grid_emission_factor_kg_mwh_source?: string | null
          grid_emission_factor_kg_mwh_source_title?: string | null
          heat_price_regulation?: string | null
          heat_price_regulation_confidence?: string | null
          heat_price_regulation_data_year?: number | null
          heat_price_regulation_source?: string | null
          heat_price_regulation_source_title?: string | null
          regulator?: string | null
          regulator_confidence?: string | null
          regulator_data_year?: number | null
          regulator_source?: string | null
          regulator_source_title?: string | null
          regulatory_regime?: string | null
          regulatory_regime_confidence?: string | null
          regulatory_regime_data_year?: number | null
          regulatory_regime_source?: string | null
          regulatory_regime_source_title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      cron_token: {
        Row: {
          created_at: string
          id: number
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          token: string
        }
        Update: {
          created_at?: string
          id?: number
          token?: string
        }
        Relationships: []
      }
      developer_profiles: {
        Row: {
          applicant_body_type:
            | Database["public"]["Enums"]["applicant_body_type"]
            | null
          company_name: string | null
          countries_of_operation: string[] | null
          created_at: string
          developer_type: Database["public"]["Enums"]["developer_type"] | null
          enterprise_size: Database["public"]["Enums"]["enterprise_size"] | null
          full_name: string
          id: string
          organization_id: string | null
          position: string | null
          project_stages: string[] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          applicant_body_type?:
            | Database["public"]["Enums"]["applicant_body_type"]
            | null
          company_name?: string | null
          countries_of_operation?: string[] | null
          created_at?: string
          developer_type?: Database["public"]["Enums"]["developer_type"] | null
          enterprise_size?:
            | Database["public"]["Enums"]["enterprise_size"]
            | null
          full_name: string
          id?: string
          organization_id?: string | null
          position?: string | null
          project_stages?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          applicant_body_type?:
            | Database["public"]["Enums"]["applicant_body_type"]
            | null
          company_name?: string | null
          countries_of_operation?: string[] | null
          created_at?: string
          developer_type?: Database["public"]["Enums"]["developer_type"] | null
          enterprise_size?:
            | Database["public"]["Enums"]["enterprise_size"]
            | null
          full_name?: string
          id?: string
          organization_id?: string | null
          position?: string | null
          project_stages?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "developer_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization"
            referencedColumns: ["id"]
          },
        ]
      }
      document: {
        Row: {
          access_level: Database["public"]["Enums"]["document_access"]
          category: string | null
          created_at: string
          file_type: string | null
          id: string
          name: string
          page_count: number | null
          project_id: string
          size_bytes: number | null
          storage_path: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          access_level?: Database["public"]["Enums"]["document_access"]
          category?: string | null
          created_at?: string
          file_type?: string | null
          id?: string
          name: string
          page_count?: number | null
          project_id: string
          size_bytes?: number | null
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          access_level?: Database["public"]["Enums"]["document_access"]
          category?: string | null
          created_at?: string
          file_type?: string | null
          id?: string
          name?: string
          page_count?: number | null
          project_id?: string
          size_bytes?: number | null
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      document_access_grant: {
        Row: {
          created_at: string
          document_id: string
          granted_at: string | null
          granted_by: string | null
          id: string
          status: Database["public"]["Enums"]["request_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id: string
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          status?: Database["public"]["Enums"]["request_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          document_id?: string
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          status?: Database["public"]["Enums"]["request_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_access_grant_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "document"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_mix_item: {
        Row: {
          created_at: string
          id: string
          project_id: string
          share_pct: number | null
          sort_order: number
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          share_pct?: number | null
          sort_order?: number
          source: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          share_pct?: number | null
          sort_order?: number
          source?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "energy_mix_item_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_summary: {
        Row: {
          capex: number | null
          concession_term_years: number | null
          created_at: string
          currency: string
          debt_margin_bps: number | null
          dscr_1x_connections: number | null
          dsra_months: number | null
          gearing_pct: number | null
          id: string
          irr_zero_connections: number | null
          lockup_dscr: number | null
          project_id: string
          target_irr_pct: number | null
          unleveraged_irr_pct: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capex?: number | null
          concession_term_years?: number | null
          created_at?: string
          currency?: string
          debt_margin_bps?: number | null
          dscr_1x_connections?: number | null
          dsra_months?: number | null
          gearing_pct?: number | null
          id?: string
          irr_zero_connections?: number | null
          lockup_dscr?: number | null
          project_id: string
          target_irr_pct?: number | null
          unleveraged_irr_pct?: number | null
          updated_at?: string
        }
        Update: {
          capex?: number | null
          concession_term_years?: number | null
          created_at?: string
          currency?: string
          debt_margin_bps?: number | null
          dscr_1x_connections?: number | null
          dsra_months?: number | null
          gearing_pct?: number | null
          id?: string
          irr_zero_connections?: number | null
          lockup_dscr?: number | null
          project_id?: string
          target_irr_pct?: number | null
          unleveraged_irr_pct?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_summary_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      funding_call: {
        Row: {
          budget_eur: number | null
          call_url: string
          created_at: string
          deadline_at: string | null
          deadline_note: string | null
          id: string
          last_verified_at: string
          notes: string | null
          opens_at: string | null
          programme_id: string
          rolling: boolean
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget_eur?: number | null
          call_url: string
          created_at?: string
          deadline_at?: string | null
          deadline_note?: string | null
          id?: string
          last_verified_at?: string
          notes?: string | null
          opens_at?: string | null
          programme_id: string
          rolling?: boolean
          slug: string
          status: string
          title: string
          updated_at?: string
        }
        Update: {
          budget_eur?: number | null
          call_url?: string
          created_at?: string
          deadline_at?: string | null
          deadline_note?: string | null
          id?: string
          last_verified_at?: string
          notes?: string | null
          opens_at?: string | null
          programme_id?: string
          rolling?: boolean
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "funding_call_programme_id_fkey"
            columns: ["programme_id"]
            isOneToOne: false
            referencedRelation: "funding_programme"
            referencedColumns: ["id"]
          },
        ]
      }
      funding_change_log: {
        Row: {
          actor: string
          at: string
          change: string
          diff: NonNullable<Json>
          entity: string
          entity_id: string
          entity_slug: string
          id: number
          source_url: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string
          at?: string
          change: string
          diff?: NonNullable<Json>
          entity: string
          entity_id: string
          entity_slug: string
          id?: never
          source_url?: string | null
        }
        Update: {
          actor?: string
          at?: string
          change?: string
          diff?: NonNullable<Json>
          entity?: string
          entity_id?: string
          entity_slug?: string
          id?: never
          source_url?: string | null
        }
        Relationships: []
      }
      funding_coverage: {
        Row: {
          last_swept_at: string | null
          notes: string | null
          scope: string
          status: string
          wave: number
        }
        ComputedFields: never
        Insert: {
          last_swept_at?: string | null
          notes?: string | null
          scope: string
          status?: string
          wave: number
        }
        Update: {
          last_swept_at?: string | null
          notes?: string | null
          scope?: string
          status?: string
          wave?: number
        }
        Relationships: []
      }
      funding_programme: {
        Row: {
          administering_body: string
          amount_basis: string | null
          applicant_types: string[]
          application_mode: string | null
          budget_eur: number | null
          budget_note: string | null
          confidence: string
          country_codes: string[]
          created_at: string
          cumulation: string | null
          id: string
          institution_id: string | null
          instrument_types: string[]
          key_conditions: string[]
          language: string
          last_verified_at: string
          level: string
          max_aid_pct: number | null
          max_amount_eur: number | null
          min_amount_eur: number | null
          name: string
          name_en: string | null
          official_url: string
          project_types: string[]
          regions: string[]
          slug: string
          source_urls: string[]
          stages: string[]
          state_aid_basis: string | null
          status: string
          summary: string
          technologies: string[]
          updated_at: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          administering_body: string
          amount_basis?: string | null
          applicant_types?: string[]
          application_mode?: string | null
          budget_eur?: number | null
          budget_note?: string | null
          confidence?: string
          country_codes?: string[]
          created_at?: string
          cumulation?: string | null
          id?: string
          institution_id?: string | null
          instrument_types: string[]
          key_conditions?: string[]
          language?: string
          last_verified_at?: string
          level: string
          max_aid_pct?: number | null
          max_amount_eur?: number | null
          min_amount_eur?: number | null
          name: string
          name_en?: string | null
          official_url: string
          project_types?: string[]
          regions?: string[]
          slug: string
          source_urls?: string[]
          stages?: string[]
          state_aid_basis?: string | null
          status?: string
          summary: string
          technologies?: string[]
          updated_at?: string
          verified_by?: string
        }
        Update: {
          administering_body?: string
          amount_basis?: string | null
          applicant_types?: string[]
          application_mode?: string | null
          budget_eur?: number | null
          budget_note?: string | null
          confidence?: string
          country_codes?: string[]
          created_at?: string
          cumulation?: string | null
          id?: string
          institution_id?: string | null
          instrument_types?: string[]
          key_conditions?: string[]
          language?: string
          last_verified_at?: string
          level?: string
          max_aid_pct?: number | null
          max_amount_eur?: number | null
          min_amount_eur?: number | null
          name?: string
          name_en?: string | null
          official_url?: string
          project_types?: string[]
          regions?: string[]
          slug?: string
          source_urls?: string[]
          stages?: string[]
          state_aid_basis?: string | null
          status?: string
          summary?: string
          technologies?: string[]
          updated_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "funding_programme_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institution"
            referencedColumns: ["id"]
          },
        ]
      }
      institution: {
        Row: {
          aliases: string[]
          country_code: string | null
          created_at: string
          description: string | null
          id: string
          kind: Database["public"]["Enums"]["institution_kind"]
          name: string
          short_name: string | null
          slug: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          country_code?: string | null
          created_at?: string
          description?: string | null
          id?: string
          kind: Database["public"]["Enums"]["institution_kind"]
          name: string
          short_name?: string | null
          slug: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          aliases?: string[]
          country_code?: string | null
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["institution_kind"]
          name?: string
          short_name?: string | null
          slug?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      investor_profiles: {
        Row: {
          capital_source: Database["public"]["Enums"]["capital_source"] | null
          company_name: string | null
          construction_risk_appetite:
            | Database["public"]["Enums"]["construction_risk_appetite"]
            | null
          created_at: string
          decision_process:
            | Database["public"]["Enums"]["decision_process"]
            | null
          earliest_stage: Database["public"]["Enums"]["project_stage"] | null
          financing_capabilities: string[]
          full_name: string
          id: string
          instrument_sought:
            | Database["public"]["Enums"]["instrument_sought"]
            | null
          investment_range:
            | Database["public"]["Enums"]["investment_range"]
            | null
          investor_type: Database["public"]["Enums"]["investor_type"] | null
          mandate_reviewed_at: string | null
          matched_instruments: string[]
          regions_of_interest: string[] | null
          technologies_of_interest: Database["public"]["Enums"]["technology"][]
          ticket_band: Database["public"]["Enums"]["ticket_band"] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          capital_source?: Database["public"]["Enums"]["capital_source"] | null
          company_name?: string | null
          construction_risk_appetite?:
            | Database["public"]["Enums"]["construction_risk_appetite"]
            | null
          created_at?: string
          decision_process?:
            | Database["public"]["Enums"]["decision_process"]
            | null
          earliest_stage?: Database["public"]["Enums"]["project_stage"] | null
          financing_capabilities?: string[]
          full_name: string
          id?: string
          instrument_sought?:
            | Database["public"]["Enums"]["instrument_sought"]
            | null
          investment_range?:
            | Database["public"]["Enums"]["investment_range"]
            | null
          investor_type?: Database["public"]["Enums"]["investor_type"] | null
          mandate_reviewed_at?: string | null
          matched_instruments?: string[]
          regions_of_interest?: string[] | null
          technologies_of_interest?: Database["public"]["Enums"]["technology"][]
          ticket_band?: Database["public"]["Enums"]["ticket_band"] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          capital_source?: Database["public"]["Enums"]["capital_source"] | null
          company_name?: string | null
          construction_risk_appetite?:
            | Database["public"]["Enums"]["construction_risk_appetite"]
            | null
          created_at?: string
          decision_process?:
            | Database["public"]["Enums"]["decision_process"]
            | null
          earliest_stage?: Database["public"]["Enums"]["project_stage"] | null
          financing_capabilities?: string[]
          full_name?: string
          id?: string
          instrument_sought?:
            | Database["public"]["Enums"]["instrument_sought"]
            | null
          investment_range?:
            | Database["public"]["Enums"]["investment_range"]
            | null
          investor_type?: Database["public"]["Enums"]["investor_type"] | null
          mandate_reviewed_at?: string | null
          matched_instruments?: string[]
          regions_of_interest?: string[] | null
          technologies_of_interest?: Database["public"]["Enums"]["technology"][]
          ticket_band?: Database["public"]["Enums"]["ticket_band"] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      legal_acceptance: {
        Row: {
          accepted_at: string
          client_accepted_at: string | null
          document: string
          id: string
          ip: string | null
          source: string
          user_agent: string | null
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          client_accepted_at?: string | null
          document: string
          id?: string
          ip?: string | null
          source: string
          user_agent?: string | null
          user_id: string
          version: string
        }
        Update: {
          accepted_at?: string
          client_accepted_at?: string | null
          document?: string
          id?: string
          ip?: string | null
          source?: string
          user_agent?: string | null
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      listing_access_criteria: {
        Row: {
          created_at: string
          electronic_execution_consent: boolean
          electronic_execution_consent_at: string | null
          id: string
          instruments_accepted: string[]
          min_ticket: number | null
          notify_users: string[]
          project_id: string
          require_construction_risk_appetite: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          electronic_execution_consent?: boolean
          electronic_execution_consent_at?: string | null
          id?: string
          instruments_accepted?: string[]
          min_ticket?: number | null
          notify_users?: string[]
          project_id: string
          require_construction_risk_appetite?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          electronic_execution_consent?: boolean
          electronic_execution_consent_at?: string | null
          id?: string
          instruments_accepted?: string[]
          min_ticket?: number | null
          notify_users?: string[]
          project_id?: string
          require_construction_risk_appetite?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_access_criteria_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      margin_profile: {
        Row: {
          as_of: string | null
          created_at: string
          customer_tariff: number | null
          gross_spread: number | null
          heat_purchase_price: number | null
          id: string
          indexation_mismatch_note: string | null
          opex_per_kwh: number | null
          project_id: string
          purchase_floor_cap: string | null
          purchase_index: string | null
          tariff_index: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          as_of?: string | null
          created_at?: string
          customer_tariff?: number | null
          gross_spread?: number | null
          heat_purchase_price?: number | null
          id?: string
          indexation_mismatch_note?: string | null
          opex_per_kwh?: number | null
          project_id: string
          purchase_floor_cap?: string | null
          purchase_index?: string | null
          tariff_index?: string | null
          updated_at?: string
        }
        Update: {
          as_of?: string | null
          created_at?: string
          customer_tariff?: number | null
          gross_spread?: number | null
          heat_purchase_price?: number | null
          id?: string
          indexation_mismatch_note?: string | null
          opex_per_kwh?: number | null
          project_id?: string
          purchase_floor_cap?: string | null
          purchase_index?: string | null
          tariff_index?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "margin_profile_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      member_message: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["member_message_kind"]
          page_url: string | null
          rating: number | null
          status: Database["public"]["Enums"]["member_message_status"]
          subject: string | null
          topic: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["member_message_kind"]
          page_url?: string | null
          rating?: number | null
          status?: Database["public"]["Enums"]["member_message_status"]
          subject?: string | null
          topic: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["member_message_kind"]
          page_url?: string | null
          rating?: number | null
          status?: Database["public"]["Enums"]["member_message_status"]
          subject?: string | null
          topic?: string
          user_id?: string
        }
        Relationships: []
      }
      milestone: {
        Row: {
          created_at: string
          description: string | null
          id: string
          label: string
          project_id: string
          sort_order: number
          status: Database["public"]["Enums"]["milestone_status"]
          target_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          label: string
          project_id: string
          sort_order?: number
          status?: Database["public"]["Enums"]["milestone_status"]
          target_date?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          project_id?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["milestone_status"]
          target_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "milestone_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      nda_document_version: {
        Row: {
          body: string
          effective_from: string
          fee_text: string
          retired_at: string | null
          sha256: string
          version: string
        }
        ComputedFields: never
        Insert: {
          body: string
          effective_from?: string
          fee_text: string
          retired_at?: string | null
          sha256: string
          version: string
        }
        Update: {
          body?: string
          effective_from?: string
          fee_text?: string
          retired_at?: string | null
          sha256?: string
          version?: string
        }
        Relationships: []
      }
      nda_signature: {
        Row: {
          document_version: string
          entity_name: string | null
          id: string
          ip_address: string | null
          project_id: string
          signatory_name: string
          signed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          document_version?: string
          entity_name?: string | null
          id?: string
          ip_address?: string | null
          project_id: string
          signatory_name: string
          signed_at?: string
          user_id: string
        }
        Update: {
          document_version?: string
          entity_name?: string | null
          id?: string
          ip_address?: string | null
          project_id?: string
          signatory_name?: string
          signed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nda_signature_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      news_fetch: {
        Row: {
          request_id: number
          requested_at: string
          source_id: string
        }
        ComputedFields: never
        Insert: {
          request_id: number
          requested_at?: string
          source_id: string
        }
        Update: {
          request_id?: number
          requested_at?: string
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_fetch_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_source"
            referencedColumns: ["id"]
          },
        ]
      }
      news_item: {
        Row: {
          category: Database["public"]["Enums"]["news_category"]
          counterparties: string[]
          country_codes: string[]
          created_at: string
          deal_value_eur: number | null
          enriched: boolean
          hidden: boolean
          id: string
          image_url: string | null
          language: string | null
          published_at: string
          publisher: string | null
          related_project_ids: string[]
          relevance: number
          source_id: string | null
          summary: string | null
          technologies: Database["public"]["Enums"]["technology"][]
          title: string
          title_en: string | null
          url: string
          why_it_matters: string | null
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["news_category"]
          counterparties?: string[]
          country_codes?: string[]
          created_at?: string
          deal_value_eur?: number | null
          enriched?: boolean
          hidden?: boolean
          id?: string
          image_url?: string | null
          language?: string | null
          published_at: string
          publisher?: string | null
          related_project_ids?: string[]
          relevance?: number
          source_id?: string | null
          summary?: string | null
          technologies?: Database["public"]["Enums"]["technology"][]
          title: string
          title_en?: string | null
          url: string
          why_it_matters?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["news_category"]
          counterparties?: string[]
          country_codes?: string[]
          created_at?: string
          deal_value_eur?: number | null
          enriched?: boolean
          hidden?: boolean
          id?: string
          image_url?: string | null
          language?: string | null
          published_at?: string
          publisher?: string | null
          related_project_ids?: string[]
          relevance?: number
          source_id?: string | null
          summary?: string | null
          technologies?: Database["public"]["Enums"]["technology"][]
          title?: string
          title_en?: string | null
          url?: string
          why_it_matters?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_item_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_source"
            referencedColumns: ["id"]
          },
        ]
      }
      news_source: {
        Row: {
          active: boolean
          consecutive_failures: number
          country_code: string | null
          created_at: string
          homepage_url: string | null
          id: string
          items_ingested: number
          keyword_filter: boolean
          kind: Database["public"]["Enums"]["news_source_kind"]
          language: string
          last_error: string | null
          last_polled_at: string | null
          last_success_at: string | null
          name: string
          notes: string | null
          poll_interval_minutes: number
          slug: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          consecutive_failures?: number
          country_code?: string | null
          created_at?: string
          homepage_url?: string | null
          id?: string
          items_ingested?: number
          keyword_filter?: boolean
          kind: Database["public"]["Enums"]["news_source_kind"]
          language?: string
          last_error?: string | null
          last_polled_at?: string | null
          last_success_at?: string | null
          name: string
          notes?: string | null
          poll_interval_minutes?: number
          slug: string
          updated_at?: string
          url: string
        }
        Update: {
          active?: boolean
          consecutive_failures?: number
          country_code?: string | null
          created_at?: string
          homepage_url?: string | null
          id?: string
          items_ingested?: number
          keyword_filter?: boolean
          kind?: Database["public"]["Enums"]["news_source_kind"]
          language?: string
          last_error?: string | null
          last_polled_at?: string | null
          last_success_at?: string | null
          name?: string
          notes?: string | null
          poll_interval_minutes?: number
          slug?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      notification: {
        Row: {
          access_request_id: string | null
          body: string | null
          created_at: string
          dedupe_key: string
          email_status: string
          id: string
          kind: string
          link: string | null
          project_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_request_id?: string | null
          body?: string | null
          created_at?: string
          dedupe_key: string
          email_status?: string
          id?: string
          kind: string
          link?: string | null
          project_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          access_request_id?: string | null
          body?: string | null
          created_at?: string
          dedupe_key?: string
          email_status?: string
          id?: string
          kind?: string
          link?: string | null
          project_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_access_request_id_fkey"
            columns: ["access_request_id"]
            isOneToOne: false
            referencedRelation: "access_request"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      offtake_ladder: {
        Row: {
          as_of: string | null
          contracted_count: number
          contracted_load_pct: number
          created_at: string
          id: string
          in_negotiation_count: number
          in_negotiation_load_pct: number
          project_id: string
          signed_connection_count: number
          signed_connection_load_pct: number
          total_buildings: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          as_of?: string | null
          contracted_count?: number
          contracted_load_pct?: number
          created_at?: string
          id?: string
          in_negotiation_count?: number
          in_negotiation_load_pct?: number
          project_id: string
          signed_connection_count?: number
          signed_connection_load_pct?: number
          total_buildings?: number | null
          updated_at?: string
        }
        Update: {
          as_of?: string | null
          contracted_count?: number
          contracted_load_pct?: number
          created_at?: string
          id?: string
          in_negotiation_count?: number
          in_negotiation_load_pct?: number
          project_id?: string
          signed_connection_count?: number
          signed_connection_load_pct?: number
          total_buildings?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offtake_ladder_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      operating_parameter: {
        Row: {
          benchmark: string | null
          created_at: string
          id: string
          parameter: string
          project_id: string
          sort_order: number
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          benchmark?: string | null
          created_at?: string
          id?: string
          parameter: string
          project_id: string
          sort_order?: number
          updated_at?: string
          value?: string | null
        }
        Update: {
          benchmark?: string | null
          created_at?: string
          id?: string
          parameter?: string
          project_id?: string
          sort_order?: number
          updated_at?: string
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operating_parameter_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      organization: {
        Row: {
          country_code: string | null
          created_at: string
          founded_year: number | null
          hq_city: string | null
          id: string
          name: string
          org_type: string
          total_capacity_mw: number | null
          updated_at: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          country_code?: string | null
          created_at?: string
          founded_year?: number | null
          hq_city?: string | null
          id?: string
          name: string
          org_type: string
          total_capacity_mw?: number | null
          updated_at?: string
          verified?: boolean
        }
        Update: {
          country_code?: string | null
          created_at?: string
          founded_year?: number | null
          hq_city?: string | null
          id?: string
          name?: string
          org_type?: string
          total_capacity_mw?: number | null
          updated_at?: string
          verified?: boolean
        }
        Relationships: []
      }
      project: {
        Row: {
          asked_fields: string[] | null
          band_until_acceptance: boolean
          capacity_mw: number | null
          city: string
          condition_survey: string | null
          country_code: string
          created_at: string
          description: string | null
          developer_id: string
          disclosure_preview_consent_at: string | null
          disclosure_preview_fingerprint: string | null
          financial_as_of: string | null
          form_version: string | null
          headline_co2_tonnes: number | null
          headline_investment: number | null
          headline_irr_pct: number | null
          households_served: number | null
          id: string
          latitude: number | null
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"]
          longitude: number | null
          network_length_km: number | null
          network_mean_age_years: number | null
          payment_model: Database["public"]["Enums"]["payment_model"] | null
          predominant_pipe_type: string | null
          project_type: Database["public"]["Enums"]["project_type"]
          public_cofinancing_status: string | null
          public_ref: string
          regulatory_as_of: string | null
          slug: string
          submission_draft: Json | null
          submission_published: Json | null
          submission_revision: number
          summary: string | null
          technical_as_of: string | null
          technology: Database["public"]["Enums"]["technology"]
          timeline_end: string | null
          timeline_start: string | null
          title: string
          updated_at: string
          verified: boolean
          visibility: Database["public"]["Enums"]["project_visibility"]
        }
        ComputedFields: never
        Insert: {
          asked_fields?: string[] | null
          band_until_acceptance?: boolean
          capacity_mw?: number | null
          city: string
          condition_survey?: string | null
          country_code: string
          created_at?: string
          description?: string | null
          developer_id: string
          disclosure_preview_consent_at?: string | null
          disclosure_preview_fingerprint?: string | null
          financial_as_of?: string | null
          form_version?: string | null
          headline_co2_tonnes?: number | null
          headline_investment?: number | null
          headline_irr_pct?: number | null
          households_served?: number | null
          id?: string
          latitude?: number | null
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"]
          longitude?: number | null
          network_length_km?: number | null
          network_mean_age_years?: number | null
          payment_model?: Database["public"]["Enums"]["payment_model"] | null
          predominant_pipe_type?: string | null
          project_type: Database["public"]["Enums"]["project_type"]
          public_cofinancing_status?: string | null
          public_ref?: string
          regulatory_as_of?: string | null
          slug: string
          submission_draft?: Json | null
          submission_published?: Json | null
          submission_revision?: number
          summary?: string | null
          technical_as_of?: string | null
          technology: Database["public"]["Enums"]["technology"]
          timeline_end?: string | null
          timeline_start?: string | null
          title: string
          updated_at?: string
          verified?: boolean
          visibility?: Database["public"]["Enums"]["project_visibility"]
        }
        Update: {
          asked_fields?: string[] | null
          band_until_acceptance?: boolean
          capacity_mw?: number | null
          city?: string
          condition_survey?: string | null
          country_code?: string
          created_at?: string
          description?: string | null
          developer_id?: string
          disclosure_preview_consent_at?: string | null
          disclosure_preview_fingerprint?: string | null
          financial_as_of?: string | null
          form_version?: string | null
          headline_co2_tonnes?: number | null
          headline_investment?: number | null
          headline_irr_pct?: number | null
          households_served?: number | null
          id?: string
          latitude?: number | null
          lifecycle_stage?: Database["public"]["Enums"]["lifecycle_stage"]
          longitude?: number | null
          network_length_km?: number | null
          network_mean_age_years?: number | null
          payment_model?: Database["public"]["Enums"]["payment_model"] | null
          predominant_pipe_type?: string | null
          project_type?: Database["public"]["Enums"]["project_type"]
          public_cofinancing_status?: string | null
          public_ref?: string
          regulatory_as_of?: string | null
          slug?: string
          submission_draft?: Json | null
          submission_published?: Json | null
          submission_revision?: number
          summary?: string | null
          technical_as_of?: string | null
          technology?: Database["public"]["Enums"]["technology"]
          timeline_end?: string | null
          timeline_start?: string | null
          title?: string
          updated_at?: string
          verified?: boolean
          visibility?: Database["public"]["Enums"]["project_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "project_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developer_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      project_advisor: {
        Row: {
          advisor_id: string
          created_at: string
          disclosed: boolean
          id: string
          project_id: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          advisor_id: string
          created_at?: string
          disclosed?: boolean
          id?: string
          project_id: string
          role?: string | null
        }
        Update: {
          advisor_id?: string
          created_at?: string
          disclosed?: boolean
          id?: string
          project_id?: string
          role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_advisor_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "advisor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_advisor_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project_case: {
        Row: {
          capex_variance_pct: number | null
          connections: number | null
          created_at: string
          equity_irr_pct: number | null
          id: string
          min_dscr: number | null
          name: Database["public"]["Enums"]["case_name"]
          power_price: number | null
          project_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capex_variance_pct?: number | null
          connections?: number | null
          created_at?: string
          equity_irr_pct?: number | null
          id?: string
          min_dscr?: number | null
          name: Database["public"]["Enums"]["case_name"]
          power_price?: number | null
          project_id: string
          updated_at?: string
        }
        Update: {
          capex_variance_pct?: number | null
          connections?: number | null
          created_at?: string
          equity_irr_pct?: number | null
          id?: string
          min_dscr?: number | null
          name?: Database["public"]["Enums"]["case_name"]
          power_price?: number | null
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_case_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project_interest: {
        Row: {
          id: string
          indicated_commitment: number | null
          introduced_at: string
          investor_user_id: string
          project_id: string
          stage: Database["public"]["Enums"]["deal_stage"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          indicated_commitment?: number | null
          introduced_at?: string
          investor_user_id: string
          project_id: string
          stage?: Database["public"]["Enums"]["deal_stage"]
          updated_at?: string
        }
        Update: {
          id?: string
          indicated_commitment?: number | null
          introduced_at?: string
          investor_user_id?: string
          project_id?: string
          stage?: Database["public"]["Enums"]["deal_stage"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_interest_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project_process: {
        Row: {
          adviser_disclosed: boolean
          as_of: string | null
          conditions_precedent: string[]
          created_at: string
          exclusivity_days: number | null
          id: string
          ioi_deadline: string | null
          loi_deadline: string | null
          management_meetings_window: string | null
          parties_under_nda: number | null
          parties_under_nda_breakdown: NonNullable<Json>
          process_type: Database["public"]["Enums"]["process_type"]
          project_id: string
          target_close: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adviser_disclosed?: boolean
          as_of?: string | null
          conditions_precedent?: string[]
          created_at?: string
          exclusivity_days?: number | null
          id?: string
          ioi_deadline?: string | null
          loi_deadline?: string | null
          management_meetings_window?: string | null
          parties_under_nda?: number | null
          parties_under_nda_breakdown?: NonNullable<Json>
          process_type?: Database["public"]["Enums"]["process_type"]
          project_id: string
          target_close?: string | null
          updated_at?: string
        }
        Update: {
          adviser_disclosed?: boolean
          as_of?: string | null
          conditions_precedent?: string[]
          created_at?: string
          exclusivity_days?: number | null
          id?: string
          ioi_deadline?: string | null
          loi_deadline?: string | null
          management_meetings_window?: string | null
          parties_under_nda?: number | null
          parties_under_nda_breakdown?: NonNullable<Json>
          process_type?: Database["public"]["Enums"]["process_type"]
          project_id?: string
          target_close?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_process_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project_stage_event: {
        Row: {
          actor_user_id: string
          from_stage: Database["public"]["Enums"]["lifecycle_stage"]
          id: string
          project_id: string
          recorded_at: string
          submission_version: string
          to_stage: Database["public"]["Enums"]["lifecycle_stage"]
        }
        ComputedFields: never
        Insert: {
          actor_user_id: string
          from_stage: Database["public"]["Enums"]["lifecycle_stage"]
          id?: string
          project_id: string
          recorded_at?: string
          submission_version: string
          to_stage: Database["public"]["Enums"]["lifecycle_stage"]
        }
        Update: {
          actor_user_id?: string
          from_stage?: Database["public"]["Enums"]["lifecycle_stage"]
          id?: string
          project_id?: string
          recorded_at?: string
          submission_version?: string
          to_stage?: Database["public"]["Enums"]["lifecycle_stage"]
        }
        Relationships: [
          {
            foreignKeyName: "project_stage_event_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project_submission_work: {
        Row: {
          document: NonNullable<Json>
          owner_user_id: string
          project_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          document: NonNullable<Json>
          owner_user_id: string
          project_id: string
          updated_at?: string
        }
        Update: {
          document?: NonNullable<Json>
          owner_user_id?: string
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_submission_work_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      project_transaction: {
        Row: {
          as_of: string | null
          board_seat_threshold: number | null
          club_max_participants: number | null
          created_at: string
          distribution_policy: string | null
          downside_equity_irr_pct: number | null
          drag_along_threshold: number | null
          drawdown_tranches: NonNullable<Json>
          equity_sought: number | null
          exit_routes: string[]
          expected_hold_years: number | null
          first_distribution_year: number | null
          id: string
          instrument: Database["public"]["Enums"]["transaction_instrument"]
          min_ticket: number | null
          observer_threshold: number | null
          post_money_ownership: NonNullable<Json>
          pre_emption: boolean
          pre_money_equity: number | null
          project_id: string
          reserved_matters: string[]
          rofr: boolean
          sponsor_cash_funded: number | null
          stake_offered_pct: number | null
          tag_along: boolean
          target_equity_irr_pct: number | null
          updated_at: string
          use_of_proceeds: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          as_of?: string | null
          board_seat_threshold?: number | null
          club_max_participants?: number | null
          created_at?: string
          distribution_policy?: string | null
          downside_equity_irr_pct?: number | null
          drag_along_threshold?: number | null
          drawdown_tranches?: NonNullable<Json>
          equity_sought?: number | null
          exit_routes?: string[]
          expected_hold_years?: number | null
          first_distribution_year?: number | null
          id?: string
          instrument?: Database["public"]["Enums"]["transaction_instrument"]
          min_ticket?: number | null
          observer_threshold?: number | null
          post_money_ownership?: NonNullable<Json>
          pre_emption?: boolean
          pre_money_equity?: number | null
          project_id: string
          reserved_matters?: string[]
          rofr?: boolean
          sponsor_cash_funded?: number | null
          stake_offered_pct?: number | null
          tag_along?: boolean
          target_equity_irr_pct?: number | null
          updated_at?: string
          use_of_proceeds?: NonNullable<Json>
        }
        Update: {
          as_of?: string | null
          board_seat_threshold?: number | null
          club_max_participants?: number | null
          created_at?: string
          distribution_policy?: string | null
          downside_equity_irr_pct?: number | null
          drag_along_threshold?: number | null
          drawdown_tranches?: NonNullable<Json>
          equity_sought?: number | null
          exit_routes?: string[]
          expected_hold_years?: number | null
          first_distribution_year?: number | null
          id?: string
          instrument?: Database["public"]["Enums"]["transaction_instrument"]
          min_ticket?: number | null
          observer_threshold?: number | null
          post_money_ownership?: NonNullable<Json>
          pre_emption?: boolean
          pre_money_equity?: number | null
          project_id?: string
          reserved_matters?: string[]
          rofr?: boolean
          sponsor_cash_funded?: number | null
          stake_offered_pct?: number | null
          tag_along?: boolean
          target_equity_irr_pct?: number | null
          updated_at?: string
          use_of_proceeds?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "project_transaction_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      public_funding: {
        Row: {
          administering_body: string | null
          amount: number | null
          base_case_assumes_award: boolean | null
          clawback_treatment: string | null
          created_at: string
          expected_decision_date: string | null
          financial_summary_id: string
          funding_status:
            | Database["public"]["Enums"]["public_funding_status"]
            | null
          id: string
          instrument_type: string | null
          programme: string | null
          programme_id: string | null
          source: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          administering_body?: string | null
          amount?: number | null
          base_case_assumes_award?: boolean | null
          clawback_treatment?: string | null
          created_at?: string
          expected_decision_date?: string | null
          financial_summary_id: string
          funding_status?:
            | Database["public"]["Enums"]["public_funding_status"]
            | null
          id?: string
          instrument_type?: string | null
          programme?: string | null
          programme_id?: string | null
          source: string
          status?: string | null
        }
        Update: {
          administering_body?: string | null
          amount?: number | null
          base_case_assumes_award?: boolean | null
          clawback_treatment?: string | null
          created_at?: string
          expected_decision_date?: string | null
          financial_summary_id?: string
          funding_status?:
            | Database["public"]["Enums"]["public_funding_status"]
            | null
          id?: string
          instrument_type?: string | null
          programme?: string | null
          programme_id?: string | null
          source?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "public_funding_financial_summary_id_fkey"
            columns: ["financial_summary_id"]
            isOneToOne: false
            referencedRelation: "financial_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_funding_programme_id_fkey"
            columns: ["programme_id"]
            isOneToOne: false
            referencedRelation: "funding_programme"
            referencedColumns: ["id"]
          },
        ]
      }
      question: {
        Row: {
          answer_body: string | null
          answered_at: string | null
          answered_by: string | null
          author_id: string
          body: string
          created_at: string
          decline_reason: string | null
          declined_at: string | null
          id: string
          is_public: boolean
          project_id: string
        }
        ComputedFields: never
        Insert: {
          answer_body?: string | null
          answered_at?: string | null
          answered_by?: string | null
          author_id: string
          body: string
          created_at?: string
          decline_reason?: string | null
          declined_at?: string | null
          id?: string
          is_public?: boolean
          project_id: string
        }
        Update: {
          answer_body?: string | null
          answered_at?: string | null
          answered_by?: string | null
          author_id?: string
          body?: string
          created_at?: string
          decline_reason?: string | null
          declined_at?: string | null
          id?: string
          is_public?: boolean
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      revenue_stream: {
        Row: {
          counterparty: string | null
          created_at: string
          financial_summary_id: string
          id: string
          pct_of_revenue: number | null
          stream: string
          structure: string | null
        }
        ComputedFields: never
        Insert: {
          counterparty?: string | null
          created_at?: string
          financial_summary_id: string
          id?: string
          pct_of_revenue?: number | null
          stream: string
          structure?: string | null
        }
        Update: {
          counterparty?: string | null
          created_at?: string
          financial_summary_id?: string
          id?: string
          pct_of_revenue?: number | null
          stream?: string
          structure?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "revenue_stream_financial_summary_id_fkey"
            columns: ["financial_summary_id"]
            isOneToOne: false
            referencedRelation: "financial_summary"
            referencedColumns: ["id"]
          },
        ]
      }
      risk: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          mitigation: string | null
          project_id: string
          severity: Database["public"]["Enums"]["risk_severity"] | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id?: string
          mitigation?: string | null
          project_id: string
          severity?: Database["public"]["Enums"]["risk_severity"] | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          mitigation?: string | null
          project_id?: string
          severity?: Database["public"]["Enums"]["risk_severity"] | null
        }
        Relationships: [
          {
            foreignKeyName: "risk_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      sustainability_profile: {
        Row: {
          co2_tonnes_per_year: number | null
          created_at: string
          eu_taxonomy_aligned: boolean | null
          eu_taxonomy_objective: string | null
          id: string
          lifetime_reduction_tonnes: number | null
          project_id: string
          renewable_share_pct: number | null
          sfdr_article: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          co2_tonnes_per_year?: number | null
          created_at?: string
          eu_taxonomy_aligned?: boolean | null
          eu_taxonomy_objective?: string | null
          id?: string
          lifetime_reduction_tonnes?: number | null
          project_id: string
          renewable_share_pct?: number | null
          sfdr_article?: number | null
          updated_at?: string
        }
        Update: {
          co2_tonnes_per_year?: number | null
          created_at?: string
          eu_taxonomy_aligned?: boolean | null
          eu_taxonomy_objective?: string | null
          id?: string
          lifetime_reduction_tonnes?: number | null
          project_id?: string
          renewable_share_pct?: number | null
          sfdr_article?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sustainability_profile_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: true
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      technology_card: {
        Row: {
          created_at: string
          description: string | null
          id: string
          project_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          project_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          project_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technology_card_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
      user_news_preference: {
        Row: {
          categories: Database["public"]["Enums"]["news_category"][]
          country_codes: string[]
          include_eu: boolean
          regions: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          categories?: Database["public"]["Enums"]["news_category"][]
          country_codes?: string[]
          include_eu?: boolean
          regions?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          categories?: Database["public"]["Enums"]["news_category"][]
          country_codes?: string[]
          include_eu?: boolean
          regions?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profile: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          first_name: string | null
          job_title: string | null
          last_name: string | null
          linkedin_url: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          first_name?: string | null
          job_title?: string | null
          last_name?: string | null
          linkedin_url?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          first_name?: string | null
          job_title?: string | null
          last_name?: string | null
          linkedin_url?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_role: {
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
      watchlist_item: {
        Row: {
          added_at: string
          id: string
          project_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          id?: string
          project_id: string
          user_id: string
        }
        Update: {
          added_at?: string
          id?: string
          project_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watchlist_item_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      project_discovery: {
        Row: {
          capacity_band: string | null
          capex_band: string | null
          country_code: string | null
          created_at: string | null
          equity_sought_band: string | null
          equity_sought_sort: number | null
          feasibility_complete: boolean | null
          id: string | null
          instrument:
            | Database["public"]["Enums"]["transaction_instrument"]
            | null
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"] | null
          min_ticket_band: string | null
          min_ticket_sort: number | null
          new_load_contracted_pct: number | null
          offtake_committed_load_pct: number | null
          project_type: Database["public"]["Enums"]["project_type"] | null
          public_funding_awarded: boolean | null
          public_ref: string | null
          target_close_quarter: string | null
          teaser_title: string | null
          technology: Database["public"]["Enums"]["technology"] | null
          transaction_terms_published: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      project_teaser: {
        Row: {
          capacity_band: string | null
          capex_band: string | null
          country_code: string | null
          created_at: string | null
          id: string | null
          instrument:
            | Database["public"]["Enums"]["transaction_instrument"]
            | null
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"] | null
          min_ticket_band: string | null
          min_ticket_sort: number | null
          offtake_committed_load_pct: number | null
          project_type: Database["public"]["Enums"]["project_type"] | null
          public_ref: string | null
          teaser_title: string | null
          technology: Database["public"]["Enums"]["technology"] | null
          transaction_terms_published: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      answer_question: {
        Args: { _answer: string; _publish?: boolean; _question_id: string }
        Returns: undefined
      }
      claim_signup_role: {
        Args: {
          _company?: string
          _full_name?: string
          _role: Database["public"]["Enums"]["app_role"]
        }
        Returns: boolean
      }
      contact_request_inbox: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin_question: string
          created_at: string
          id: string
          introduced_at: string
          kind: string
          message: string
          previous_requests: number
          project_title: string
          reason: string
          referral_position: string
          requester_id: string
          requester_name: string
          state: string
          target_name: string
        }[]
      }
      decline_question: {
        Args: { _question_id: string; _reason: string }
        Returns: undefined
      }
      investor_document: {
        Args: { _banded?: boolean; _document: Json }
        Returns: Json
      }
      investor_document_index: {
        Args: { _project_id: string }
        Returns: {
          access_level: Database["public"]["Enums"]["document_access"]
          created_at: string
          file_type: string
          id: string
          label: string
        }[]
      }
      investor_project: { Args: { _project_id: string }; Returns: Json }
      is_qualified_investor: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      member_message_inbox: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["member_message_kind"]
          rating: number
          sender_email: string
          status: Database["public"]["Enums"]["member_message_status"]
          subject: string
          topic: string
        }[]
      }
      news_claim_fetched: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          error_msg: string
          source_id: string
          status_code: number
        }[]
      }
      news_project_links: {
        Args: { _news_ids?: string[]; _project_id?: string }
        Returns: {
          news_item_id: string
          project_id: string
        }[]
      }
      news_source_health: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          consecutive_failures: number
          country_code: string
          items_ingested: number
          kind: Database["public"]["Enums"]["news_source_kind"]
          last_error: string
          last_polled_at: string
          last_success_at: string
          name: string
          slug: string
        }[]
      }
      preview_investor_document: {
        Args: { _banded?: boolean; _document: Json }
        Returns: Json
      }
      project_discovery_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          capacity_band: string
          capex_band: string
          country_code: string
          created_at: string
          equity_sought_band: string
          equity_sought_sort: number
          feasibility_complete: boolean
          id: string
          instrument: Database["public"]["Enums"]["transaction_instrument"]
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"]
          min_ticket_band: string
          min_ticket_sort: number
          new_load_contracted_pct: number
          offtake_committed_load_pct: number
          project_type: Database["public"]["Enums"]["project_type"]
          public_funding_awarded: boolean
          public_ref: string
          target_close_quarter: string
          teaser_title: string
          technology: Database["public"]["Enums"]["technology"]
          transaction_terms_published: boolean
        }[]
      }
      project_identity: { Args: { _project_id: string }; Returns: Json }
      project_owner_user_id: { Args: { _project_id: string }; Returns: string }
      project_pdf_inputs: { Args: { _project_id: string }; Returns: Json }
      project_teaser_rows: {
        Args: Record<PropertyKey, never>
        Returns: {
          capacity_band: string
          capex_band: string
          country_code: string
          created_at: string
          id: string
          instrument: Database["public"]["Enums"]["transaction_instrument"]
          lifecycle_stage: Database["public"]["Enums"]["lifecycle_stage"]
          min_ticket_band: string
          min_ticket_sort: number
          offtake_committed_load_pct: number
          project_type: Database["public"]["Enums"]["project_type"]
          public_ref: string
          teaser_title: string
          technology: Database["public"]["Enums"]["technology"]
          transaction_terms_published: boolean
        }[]
      }
      publish_project: { Args: { payload: Json }; Returns: Json }
      question_response_record: {
        Args: { _project_id: string }
        Returns: {
          declined_count: number
          median_hours: number
          open_count: number
        }[]
      }
      record_legal_acceptance: {
        Args: {
          p_client_accepted_at?: string
          p_items: Json
          p_source?: string
        }
        Returns: number
      }
      save_stage_listing: {
        Args: {
          _document: Json
          _payload: Json
          _project_id?: string
          _publish?: boolean
          _revision?: number
        }
        Returns: Json
      }
    }
    Enums: {
      absence_reason:
        | "not_asked"
        | "does_not_exist_yet"
        | "not_applicable"
        | "not_provided"
      access_decline_reason:
        | "ticket_too_small"
        | "wrong_instrument"
        | "conflict"
        | "process_closed"
        | "not_now"
        | "other"
      access_scope: "identity_and_data" | "full_including_dataroom"
      access_state:
        | "pending"
        | "granted"
        | "granted_full"
        | "declined"
        | "withdrawn"
        | "lapsed"
      advisor_category: "financial" | "legal" | "technical"
      app_role: "admin" | "developer" | "investor" | "advisor"
      applicant_body_type:
        | "municipality"
        | "municipal_utility"
        | "public_body"
        | "private_developer"
        | "cooperative"
        | "financial_intermediary"
      capital_source:
        | "fund_with_dry_powder"
        | "balance_sheet"
        | "club_to_be_assembled"
        | "advising_a_client"
      case_name: "base" | "downside" | "stress" | "upside"
      construction_risk_appetite: "yes" | "no" | "only_fixed_price_date_certain"
      deal_stage:
        | "interest_logged"
        | "data_room"
        | "due_diligence"
        | "term_sheet"
        | "financial_close"
        | "watchlisted"
        | "interest_submitted"
        | "access_granted"
        | "ioi"
        | "loi"
        | "closed"
      decision_process: "discretionary" | "ic_approval" | "lp_consent"
      developer_type:
        | "utility"
        | "municipality"
        | "private_developer"
        | "energy_company"
        | "esco"
        | "other"
      document_access: "public" | "gated"
      enterprise_size: "sme" | "large" | "not_applicable"
      institution_kind:
        | "eu_body"
        | "multilateral"
        | "promotional_bank"
        | "national_fund"
        | "ministry"
        | "regional_body"
      instrument_sought: "equity"
      investment_range:
        | "under_1m"
        | "1m_5m"
        | "5m_25m"
        | "25m_100m"
        | "over_100m"
      investor_entity_type:
        | "infra_fund"
        | "pension"
        | "insurer"
        | "family_office"
        | "regional_fund"
        | "municipal_utility"
        | "esco"
        | "corporate"
        | "bank_or_debt_fund"
        | "other"
      investor_type:
        | "fund"
        | "family_office"
        | "corporate"
        | "individual"
        | "other"
      lifecycle_stage:
        | "concept"
        | "pre_feasibility"
        | "feasibility"
        | "development"
        | "ready_to_build"
        | "due_diligence"
        | "construction"
        | "commissioning"
        | "operational"
      member_message_kind: "support" | "feedback"
      member_message_status: "open" | "answered" | "closed"
      milestone_status: "completed" | "in_progress" | "upcoming"
      news_category:
        | "deal"
        | "policy"
        | "funding"
        | "project"
        | "market"
        | "technology"
        | "other"
      news_source_kind: "rss" | "gdelt" | "scraper"
      offtake_tier:
        | "contracted"
        | "signed_connection_agreement"
        | "in_negotiation"
      payment_model: "availability" | "user_driven" | "direct_user"
      process_type: "bilateral" | "competitive"
      project_stage:
        | "concept"
        | "feasibility"
        | "development"
        | "construction"
        | "operational"
      project_type: "greenfield" | "brownfield" | "expansion" | "modernisation"
      project_visibility: "draft" | "listed" | "archived"
      public_funding_status:
        | "intending"
        | "applied"
        | "decision_pending"
        | "awarded"
        | "declined"
      request_status: "requested" | "approved" | "denied" | "withdrawn"
      risk_severity: "low" | "medium" | "high"
      technology:
        | "geothermal"
        | "biomass_chp"
        | "waste_heat_recovery"
        | "solar_thermal"
        | "large_heat_pump"
        | "river_water_cooling"
        | "seawater_cooling"
        | "thermal_storage"
        | "hybrid"
      ticket_band: "under_1m" | "1m_3m" | "3m_5m" | "5m_10m" | "10m_plus"
      transaction_instrument:
        | "equity"
        | "equity_and_shareholder_loan"
        | "preferred_equity"
        | "mezzanine"
        | "convertible"
        | "other"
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
      absence_reason: [
        "not_asked",
        "does_not_exist_yet",
        "not_applicable",
        "not_provided",
      ],
      access_decline_reason: [
        "ticket_too_small",
        "wrong_instrument",
        "conflict",
        "process_closed",
        "not_now",
        "other",
      ],
      access_scope: ["identity_and_data", "full_including_dataroom"],
      access_state: [
        "pending",
        "granted",
        "granted_full",
        "declined",
        "withdrawn",
        "lapsed",
      ],
      advisor_category: ["financial", "legal", "technical"],
      app_role: ["admin", "developer", "investor", "advisor"],
      applicant_body_type: [
        "municipality",
        "municipal_utility",
        "public_body",
        "private_developer",
        "cooperative",
        "financial_intermediary",
      ],
      capital_source: [
        "fund_with_dry_powder",
        "balance_sheet",
        "club_to_be_assembled",
        "advising_a_client",
      ],
      case_name: ["base", "downside", "stress", "upside"],
      construction_risk_appetite: [
        "yes",
        "no",
        "only_fixed_price_date_certain",
      ],
      deal_stage: [
        "interest_logged",
        "data_room",
        "due_diligence",
        "term_sheet",
        "financial_close",
        "watchlisted",
        "interest_submitted",
        "access_granted",
        "ioi",
        "loi",
        "closed",
      ],
      decision_process: ["discretionary", "ic_approval", "lp_consent"],
      developer_type: [
        "utility",
        "municipality",
        "private_developer",
        "energy_company",
        "esco",
        "other",
      ],
      document_access: ["public", "gated"],
      enterprise_size: ["sme", "large", "not_applicable"],
      institution_kind: [
        "eu_body",
        "multilateral",
        "promotional_bank",
        "national_fund",
        "ministry",
        "regional_body",
      ],
      instrument_sought: ["equity"],
      investment_range: [
        "under_1m",
        "1m_5m",
        "5m_25m",
        "25m_100m",
        "over_100m",
      ],
      investor_entity_type: [
        "infra_fund",
        "pension",
        "insurer",
        "family_office",
        "regional_fund",
        "municipal_utility",
        "esco",
        "corporate",
        "bank_or_debt_fund",
        "other",
      ],
      investor_type: [
        "fund",
        "family_office",
        "corporate",
        "individual",
        "other",
      ],
      lifecycle_stage: [
        "concept",
        "pre_feasibility",
        "feasibility",
        "development",
        "ready_to_build",
        "due_diligence",
        "construction",
        "commissioning",
        "operational",
      ],
      member_message_kind: ["support", "feedback"],
      member_message_status: ["open", "answered", "closed"],
      milestone_status: ["completed", "in_progress", "upcoming"],
      news_category: [
        "deal",
        "policy",
        "funding",
        "project",
        "market",
        "technology",
        "other",
      ],
      news_source_kind: ["rss", "gdelt", "scraper"],
      offtake_tier: [
        "contracted",
        "signed_connection_agreement",
        "in_negotiation",
      ],
      payment_model: ["availability", "user_driven", "direct_user"],
      process_type: ["bilateral", "competitive"],
      project_stage: [
        "concept",
        "feasibility",
        "development",
        "construction",
        "operational",
      ],
      project_type: ["greenfield", "brownfield", "expansion", "modernisation"],
      project_visibility: ["draft", "listed", "archived"],
      public_funding_status: [
        "intending",
        "applied",
        "decision_pending",
        "awarded",
        "declined",
      ],
      request_status: ["requested", "approved", "denied", "withdrawn"],
      risk_severity: ["low", "medium", "high"],
      technology: [
        "geothermal",
        "biomass_chp",
        "waste_heat_recovery",
        "solar_thermal",
        "large_heat_pump",
        "river_water_cooling",
        "seawater_cooling",
        "thermal_storage",
        "hybrid",
      ],
      ticket_band: ["under_1m", "1m_3m", "3m_5m", "5m_10m", "10m_plus"],
      transaction_instrument: [
        "equity",
        "equity_and_shareholder_loan",
        "preferred_equity",
        "mezzanine",
        "convertible",
        "other",
      ],
    },
  },
} as const
