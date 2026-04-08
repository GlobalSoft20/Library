import { supabase } from "@/integrations/supabase/client";

interface ActivityLogPayload {
  actionType: string;
  tableName: string;
  recordId?: string;
  oldData?: any;
  newData?: any;
}

export async function logActivity(payload: ActivityLogPayload) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      console.warn("No authenticated user for activity logging");
      return;
    }

    // Get user agent and IP (IP is usually set by Supabase)
    const userAgent = navigator.userAgent;

    const { error } = await supabase.from("activity_logs").insert([
      {
        user_id: user.id,
        action_type: payload.actionType,
        table_name: payload.tableName,
        record_id: payload.recordId,
        old_data: payload.oldData,
        new_data: payload.newData,
        user_agent: userAgent,
      },
    ]);

    if (error) {
      console.error("Error logging activity:", error);
    }
  } catch (error) {
    console.error("Unexpected error in activity logging:", error);
  }
}

export function useActivityLog() {
  const log = async (payload: ActivityLogPayload) => {
    await logActivity(payload);
  };

  return { log };
}
