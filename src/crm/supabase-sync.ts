import type { CrmData } from "./types";

export const CRM_SNAPSHOT_ID = "default";
export const CRM_SNAPSHOTS_TABLE = "crm_snapshots";

type SupabaseError = { message?: string } | null;

type SnapshotRow = {
  data: CrmData;
};

export type SnapshotClient = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => {
        maybeSingle: () => Promise<{ data: SnapshotRow | null; error: SupabaseError }>;
      };
    };
    upsert: (payload: { id: string; data: CrmData }) => Promise<{ error: SupabaseError }>;
  };
};

function assertNoSupabaseError(error: SupabaseError) {
  if (error) {
    throw new Error(error.message ?? "Supabase CRM sync failed");
  }
}

export async function saveCrmDataToSupabase(client: SnapshotClient, data: CrmData): Promise<void> {
  const { error } = await client.from(CRM_SNAPSHOTS_TABLE).upsert({
    id: CRM_SNAPSHOT_ID,
    data,
  });

  assertNoSupabaseError(error);
}

export async function loadCrmDataFromSupabase(
  client: SnapshotClient,
  fallback: CrmData,
): Promise<CrmData> {
  const { data, error } = await client
    .from(CRM_SNAPSHOTS_TABLE)
    .select("data")
    .eq("id", CRM_SNAPSHOT_ID)
    .maybeSingle();

  assertNoSupabaseError(error);

  if (data?.data) {
    return data.data;
  }

  await saveCrmDataToSupabase(client, fallback);
  return fallback;
}
