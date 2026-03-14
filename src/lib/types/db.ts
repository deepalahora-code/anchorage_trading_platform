export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      institutions: {
        Row: {
          id: string;
          name: string;
          country: string;
          kyc_status: "pending" | "approved" | "rejected";
          tier: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          country: string;
          kyc_status?: "pending" | "approved" | "rejected";
          tier?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          country?: string;
          kyc_status?: "pending" | "approved" | "rejected";
          tier?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      users: {
        Row: {
          id: string;
          institution_id: string;
          role: "admin" | "trader" | "viewer";
          mfa_enabled: boolean;
          full_name: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          institution_id: string;
          role: "admin" | "trader" | "viewer";
          mfa_enabled?: boolean;
          full_name?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          institution_id?: string;
          role?: "admin" | "trader" | "viewer";
          mfa_enabled?: boolean;
          full_name?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "users_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          }
        ];
      };
      wallets: {
        Row: {
          id: string;
          institution_id: string;
          chain: "BTC" | "ETH";
          address: string;
          type: "hot" | "cold";
          provider_ref: string | null;
          status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          institution_id: string;
          chain: "BTC" | "ETH";
          address: string;
          type: "hot" | "cold";
          provider_ref?: string | null;
          status?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          institution_id?: string;
          chain?: "BTC" | "ETH";
          address?: string;
          type?: "hot" | "cold";
          provider_ref?: string | null;
          status?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallets_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          }
        ];
      };
      orders: {
        Row: {
          id: string;
          institution_id: string;
          user_id: string;
          side: "buy" | "sell";
          asset_pair: string;
          quantity: string;
          price: string;
          status: "pending" | "filled" | "cancelled";
          provider_ref: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          institution_id: string;
          user_id: string;
          side: "buy" | "sell";
          asset_pair: string;
          quantity: string;
          price: string;
          status: "pending" | "filled" | "cancelled";
          provider_ref?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          institution_id?: string;
          user_id?: string;
          side?: "buy" | "sell";
          asset_pair?: string;
          quantity?: string;
          price?: string;
          status?: "pending" | "filled" | "cancelled";
          provider_ref?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      portfolio_snapshots: {
        Row: {
          id: string;
          institution_id: string;
          total_aum_usd: string;
          btc_value: string;
          eth_value: string;
          snapshot_at: string;
        };
        Insert: {
          id?: string;
          institution_id: string;
          total_aum_usd?: string;
          btc_value?: string;
          eth_value?: string;
          snapshot_at?: string;
        };
        Update: {
          id?: string;
          institution_id?: string;
          total_aum_usd?: string;
          btc_value?: string;
          eth_value?: string;
          snapshot_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portfolio_snapshots_institution_id_fkey";
            columns: ["institution_id"];
            isOneToOne: false;
            referencedRelation: "institutions";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_audit_log: {
        Args: {
          p_action: string;
          p_metadata?: Json;
        };
        Returns: string;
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
