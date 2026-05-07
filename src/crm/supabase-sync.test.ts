import assert from "node:assert/strict";
import test from "node:test";
import type { CrmData } from "./types.ts";
import { buildSeed } from "./seed.ts";
import {
  CRM_SNAPSHOT_ID,
  loadCrmDataFromSupabase,
  saveCrmDataToSupabase,
} from "./supabase-sync.ts";

function createFakeClient(rowData?: CrmData) {
  const calls: Array<{ table: string; payload: unknown }> = [];

  return {
    calls,
    from(table: string) {
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: async () => ({
                  data: rowData ? { data: rowData } : null,
                  error: null,
                }),
              };
            },
          };
        },
        upsert: async (payload: unknown) => {
          calls.push({ table, payload });
          return { error: null };
        },
      };
    },
  };
}

test("loads an existing CRM snapshot from Supabase", async () => {
  const remoteData = buildSeed();
  remoteData.leads = [{ ...remoteData.leads[0], name: "Remote Lead" }];
  const client = createFakeClient(remoteData);

  const result = await loadCrmDataFromSupabase(client, buildSeed());

  assert.equal(result.leads[0].name, "Remote Lead");
});

test("seeds Supabase with fallback data when no snapshot exists", async () => {
  const fallback = buildSeed();
  const client = createFakeClient();

  const result = await loadCrmDataFromSupabase(client, fallback);

  assert.equal(result, fallback);
  assert.equal(client.calls[0].table, "crm_snapshots");
  assert.deepEqual(client.calls[0].payload, {
    id: CRM_SNAPSHOT_ID,
    data: fallback,
  });
});

test("saves CRM snapshots using the stable default row", async () => {
  const data = buildSeed();
  const client = createFakeClient();

  await saveCrmDataToSupabase(client, data);

  assert.deepEqual(client.calls[0], {
    table: "crm_snapshots",
    payload: {
      id: CRM_SNAPSHOT_ID,
      data,
    },
  });
});
