// Application-owned schema extension for Drizzle migrations. Lovable regenerates
// integrations/supabase/types.ts independently of repository migration history.
// Keep the same authenticated client and RLS; do not create a service-role client.
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

type EternalTables = {
      life_audio: {
        Row:{comment_id:string;clip:string;mime:string;peaks:number[]}
        Insert:never
        Update:never
        Relationships:[]
      }
      library_entries: {
        Row: { user_id: string; manga_id: string; reading_status: string | null; rating: number | null; updated_at: string }
        ComputedFields: never
        Insert: { user_id: string; manga_id: string; reading_status?: string | null; rating?: number | null; updated_at?: string }
        Update: { user_id?: string; manga_id?: string; reading_status?: string | null; rating?: number | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "library_entries_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "library_entries_manga_id_fkey"; columns: ["manga_id"]; isOneToOne: false; referencedRelation: "manga"; referencedColumns: ["id"] },
        ]
      }
      library_collections: {
        Row: { id: string; user_id: string; name: string; created_at: string }
        ComputedFields: never
        Insert: { id?: string; user_id: string; name: string; created_at?: string }
        Update: { id?: string; user_id?: string; name?: string; created_at?: string }
        Relationships: [
          { foreignKeyName: "library_collections_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
        ]
      }
      library_collection_items: {
        Row: { collection_id: string; user_id: string; manga_id: string; created_at: string }
        ComputedFields: never
        Insert: { collection_id: string; user_id: string; manga_id: string; created_at?: string }
        Update: { collection_id?: string; user_id?: string; manga_id?: string; created_at?: string }
        Relationships: [
          { foreignKeyName: "library_collection_items_collection_id_user_id_fkey"; columns: ["collection_id", "user_id"]; isOneToOne: false; referencedRelation: "library_collections"; referencedColumns: ["id", "user_id"] },
          { foreignKeyName: "library_collection_items_manga_id_fkey"; columns: ["manga_id"]; isOneToOne: false; referencedRelation: "manga"; referencedColumns: ["id"] },
        ]
      }
      radar_watch_preferences: {
        Row: { user_id: string; manga_id: string; enabled: boolean; updated_at: string }
        ComputedFields: never
        Insert: { user_id: string; manga_id: string; enabled?: boolean; updated_at?: string }
        Update: { user_id?: string; manga_id?: string; enabled?: boolean; updated_at?: string }
        Relationships: [
          { foreignKeyName: "radar_watch_preferences_user_id_fkey"; columns: ["user_id"]; isOneToOne: false; referencedRelation: "profiles"; referencedColumns: ["id"] },
          { foreignKeyName: "radar_watch_preferences_manga_id_fkey"; columns: ["manga_id"]; isOneToOne: false; referencedRelation: "manga"; referencedColumns: ["id"] },
        ]
      }
};
type EternalFunctions = {
      eternal_life: { Args: { op: string; args: Json }; Returns: Json }
      life_voice: { Args: { args: Json }; Returns: string }
      eternal_pulse: { Args: { op: string; args: Json }; Returns: Json }
      // NULL pauses page sharing; the SQL RPC explicitly accepts it.
      peer_position: {
        Args: { p_chapter: string; p_page: number | null; p_room: string }
        Returns: Json
      }
      creator_hub: { Args: { op?: string; payload?: Json }; Returns: Json }
      living_system: { Args: { op?: string; arg?: string }; Returns: Json }
      divine_system: { Args: { op?: string; n?: number; work?: string }; Returns: Json }
      divine_marks: { Args: { p_users: string[] }; Returns: Json }
      ask_divine_aid: { Args: { p_encounter: number; p_hit: number }; Returns: number }
      work_rating: { Args: { p_work: string; p_stars?: number }; Returns: Json }
      library_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      eternal_awards: { Args: { p_work?: string }; Returns: Json }
      nominate_eternal_work: { Args: { p_work: string; p_edition: string }; Returns: undefined }
      radar_snapshot: {
        Args: { p_month: string; p_day?: string; p_followed?: boolean; p_unread?: boolean; p_offset?: number }
        Returns: Json
      }
      radar_sync_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
};
type PublicSchema = Database["public"];
export type EternalDatabase = Omit<Database, "public"> & {
  public: Omit<PublicSchema, "Tables" | "Functions"> & {
    Tables: Omit<PublicSchema["Tables"], keyof EternalTables> & EternalTables;
    Functions: Omit<PublicSchema["Functions"], keyof EternalFunctions> & EternalFunctions;
  };
};
export const eternalSupabase = supabase as unknown as SupabaseClient<EternalDatabase>;
