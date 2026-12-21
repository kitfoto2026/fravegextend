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
      checkout_links: {
        Row: {
          product_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          product_id: string
          updated_at?: string
          url: string
        }
        Update: {
          product_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      integration_secrets: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      newsletter_subscriptions: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      product_prices: {
        Row: {
          price: number
          product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          price: number
          product_id: string
          updated_at?: string
        }
        Update: {
          price?: number
          product_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      store_carts: {
        Row: {
          items: NonNullable<Json>
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          items?: NonNullable<Json>
          token_hash: string
          updated_at?: string
        }
        Update: {
          items?: NonNullable<Json>
          token_hash?: string
          updated_at?: string
        }
        Relationships: []
      }
      tracked_orders: {
        Row: {
          approval_source_time: string | null
          approved_at: string | null
          campaign: NonNullable<Json>
          confirmed_at: string | null
          created_at: string
          currency: string
          customer: NonNullable<Json>
          google_error: string | null
          google_status: string
          last_event: string
          meta_error: string | null
          meta_status: string
          order_id: string
          payment_status: string
          platform: string
          product: string | null
          provider_order_id: string | null
          shopify_order_id: string | null
          updated_at: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          approval_source_time?: string | null
          approved_at?: string | null
          campaign?: NonNullable<Json>
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          customer?: NonNullable<Json>
          google_error?: string | null
          google_status?: string
          last_event: string
          meta_error?: string | null
          meta_status?: string
          order_id: string
          payment_status: string
          platform?: string
          product?: string | null
          provider_order_id?: string | null
          shopify_order_id?: string | null
          updated_at?: string
          value?: number | null
        }
        Update: {
          approval_source_time?: string | null
          approved_at?: string | null
          campaign?: NonNullable<Json>
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          customer?: NonNullable<Json>
          google_error?: string | null
          google_status?: string
          last_event?: string
          meta_error?: string | null
          meta_status?: string
          order_id?: string
          payment_status?: string
          platform?: string
          product?: string | null
          provider_order_id?: string | null
          shopify_order_id?: string | null
          updated_at?: string
          value?: number | null
        }
        Relationships: []
      }
      tracking_settings: {
        Row: {
          appmax_enabled: boolean
          appmax_site_id: string
          google_ads_conversion_id: string
          google_ads_conversion_label: string
          google_enabled: boolean
          google_tag_id: string
          id: number
          meta_capi_enabled: boolean
          meta_enabled: boolean
          meta_pixel_id: string
          meta_test_event_code: string
          shopify_domain: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appmax_enabled?: boolean
          appmax_site_id?: string
          google_ads_conversion_id?: string
          google_ads_conversion_label?: string
          google_enabled?: boolean
          google_tag_id?: string
          id?: number
          meta_capi_enabled?: boolean
          meta_enabled?: boolean
          meta_pixel_id?: string
          meta_test_event_code?: string
          shopify_domain?: string
          updated_at?: string
        }
        Update: {
          appmax_enabled?: boolean
          appmax_site_id?: string
          google_ads_conversion_id?: string
          google_ads_conversion_label?: string
          google_enabled?: boolean
          google_tag_id?: string
          id?: number
          meta_capi_enabled?: boolean
          meta_enabled?: boolean
          meta_pixel_id?: string
          meta_test_event_code?: string
          shopify_domain?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      read_store_cart: { Args: { cart_token: string }; Returns: Json }
      record_appmax_confirmation: {
        Args: { p_order: Json }
        Returns: undefined
      }
      write_store_cart: {
        Args: { cart_items: Json; cart_token: string }
        Returns: undefined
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
