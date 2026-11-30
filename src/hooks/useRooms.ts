import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export type Room = Tables<"rooms">;

export function useRooms(activeOnly = false) {
  return useQuery({
    queryKey: ["rooms", activeOnly],
    queryFn: async () => {
      let q = supabase.from("rooms").select("*").order("name");
      if (activeOnly) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) throw error;
      return data as Room[];
    },
  });
}

export function useCreateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (room: TablesInsert<"rooms">) => {
      const { data, error } = await supabase.from("rooms").insert(room).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] }),
  });
}

export function useUpdateRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"rooms"> & { id: string }) => {
      const { data, error } = await supabase.from("rooms").update(updates).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] }),
  });
}

export function useDeleteRoom() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { count, error: cErr } = await supabase
        .from("reservations").select("id", { count: "exact", head: true }).eq("room_id", id);
      if (cErr) throw new Error("Não foi possível verificar as reservas da sala.");
      if ((count ?? 0) > 0) throw new Error(`Esta sala tem ${count} reserva(s) associada(s). Desative-a em vez de eliminar, para manter o histórico.`);
      const { error } = await supabase.from("rooms").delete().eq("id", id);
      if (error) throw new Error("Não foi possível eliminar a sala.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rooms"] }),
  });
}
