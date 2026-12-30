export type UserRole = "cliente" | "admin";

export type ProductStatus = "draft" | "active" | "archived";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
};

export type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductAttributes = {
  finish?: string;
  coverage?: string;
  skinTypes?: string[];
  benefits?: string[];
  certifications?: string[];
  size?: string;
  ingredients?: string;
  howToUse?: string;
};

export type ProductRow = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  base_price_cents: number;
  compare_at_price_cents: number | null;
  status: ProductStatus;
  is_featured: boolean;
  // Opcional: la columna existe solo tras aplicar la migración 0006.
  attributes?: ProductAttributes | null;
  created_at: string;
  updated_at: string;
};

export type ProductVariantRow = {
  id: string;
  product_id: string;
  sku: string | null;
  name: string;
  shade_hex: string | null;
  presentation: string | null;
  price_cents: number | null;
  stock_quantity: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type ProductImageRow = {
  id: string;
  product_id: string;
  variant_id: string | null;
  storage_path: string;
  url: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
  created_at: string;
};

export type OrderRow = {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: Json;
  currency: string;
  subtotal_cents: number;
  shipping_cents: number;
  discount_cents: number;
  total_cents: number;
  status: OrderStatus;
  payment_status: PaymentStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_name: string;
  variant_name: string;
  sku: string | null;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          phone?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          phone?: string | null;
          role?: UserRole;
          updated_at?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: ProductRow;
        Insert: {
          id?: string;
          category_id?: string | null;
          name: string;
          slug: string;
          short_description?: string | null;
          description?: string | null;
          base_price_cents: number;
          compare_at_price_cents?: number | null;
          status?: ProductStatus;
          is_featured?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string | null;
          name?: string;
          slug?: string;
          short_description?: string | null;
          description?: string | null;
          base_price_cents?: number;
          compare_at_price_cents?: number | null;
          status?: ProductStatus;
          is_featured?: boolean;
          attributes?: ProductAttributes;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_variants: {
        Row: ProductVariantRow;
        Insert: {
          id?: string;
          product_id: string;
          sku?: string | null;
          name?: string;
          shade_hex?: string | null;
          presentation?: string | null;
          price_cents?: number | null;
          stock_quantity?: number;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          product_id?: string;
          sku?: string | null;
          name?: string;
          shade_hex?: string | null;
          presentation?: string | null;
          price_cents?: number | null;
          stock_quantity?: number;
          is_active?: boolean;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: ProductImageRow;
        Insert: {
          id?: string;
          product_id: string;
          variant_id?: string | null;
          storage_path: string;
          url: string;
          alt_text?: string;
          is_primary?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          variant_id?: string | null;
          alt_text?: string;
          is_primary?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      orders: {
        Row: OrderRow;
        Insert: {
          id?: string;
          order_number: string;
          user_id?: string | null;
          customer_email: string;
          customer_name: string;
          customer_phone: string;
          shipping_address?: Json;
          currency?: string;
          subtotal_cents: number;
          shipping_cents?: number;
          discount_cents?: number;
          total_cents: number;
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          order_number?: string;
          user_id?: string | null;
          customer_email?: string;
          customer_name?: string;
          customer_phone?: string;
          shipping_address?: Json;
          currency?: string;
          subtotal_cents?: number;
          shipping_cents?: number;
          discount_cents?: number;
          total_cents?: number;
          status?: OrderStatus;
          payment_status?: PaymentStatus;
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: OrderItemRow;
        Insert: {
          id?: string;
          order_id: string;
          product_name: string;
          variant_name?: string;
          sku?: string | null;
          unit_price_cents: number;
          quantity: number;
          line_total_cents: number;
          created_at?: string;
        };
        Update: {
          order_id?: string;
          product_name?: string;
          variant_name?: string;
          sku?: string | null;
          unit_price_cents?: number;
          quantity?: number;
          line_total_cents?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      save_catalog_product: {
        Args: { p_product: Json; p_variants: Json[]; p_create_only: boolean };
        Returns: string;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: string | null;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
