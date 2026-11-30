import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const KEY = "allow_reservation_delete";

export function useAllowReservationDelete() {
  return useQuery({
    queryKey: ["app_settings", KEY],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("bool_value").eq("key", KEY).maybeSingle();
      if (error) throw new Error("Não foi possível carregar as definições.");
      return data?.bool_value ?? false;
    },
  });
}

export function useSetAllowReservationDelete() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase.from("app_settings").upsert({ key: KEY, bool_value: value, updated_at: new Date().toISOString() });
      if (error) throw new Error("Não foi possível alterar a definição.");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["app_settings", KEY] }),
  });
}
