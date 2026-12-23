import { describe, it, expect, beforeEach, vi } from "vitest";

const update = vi.fn();
const invoke = vi.fn((..._args: unknown[]) => Promise.resolve({ data: null, error: null }));
const eq = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      update: (values: unknown) => {
        update(values);
        return { eq: (...args: unknown[]) => { eq(...args); return Promise.resolve({ error: null }); } };
      },
    }),
    rpc: vi.fn(() => Promise.resolve({ error: null })),
    functions: { invoke: (...args: unknown[]) => invoke(...args) },
  },
}));

import { enqueueAction, loadQueue, getQueueLength, processQueue } from "./syncQueue";

describe("syncQueue", () => {
  beforeEach(() => {
    localStorage.clear();
    update.mockClear();
    eq.mockClear();
    invoke.mockClear();
  });

  it("persists queued actions", () => {
    enqueueAction("update_status", { userId: "u1", status: "ok" });
    enqueueAction("update_name", { userId: "u1", name: "Ana" });
    expect(getQueueLength()).toBe(2);
    expect(loadQueue().map((a) => a.type)).toEqual(["update_status", "update_name"]);
  });

  it("survives corrupted storage", () => {
    localStorage.setItem("sync-queue", "{not json");
    expect(loadQueue()).toEqual([]);
  });

  it("syncs a location with the time it was recorded, not the sync time", async () => {
    const action = enqueueAction("share_location", { userId: "u1", lat: 40.4, lng: -3.7, status: "help" });
    await new Promise((r) => setTimeout(r, 5));

    const { processed } = await processQueue();

    expect(processed).toBe(1);
    expect(getQueueLength()).toBe(0);
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ latitude: 40.4, longitude: -3.7, location_updated_at: action.createdAt }),
    );
    expect(eq).toHaveBeenCalledWith("user_id", "u1");
  });

  it("asks the server to alert the Knot when a HELP status syncs, but not for OK", async () => {
    enqueueAction("update_status", { userId: "u1", status: "ok" });
    enqueueAction("update_status", { userId: "u1", status: "help" });
    await processQueue();
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith("notify-knot", { method: "POST", body: {} });
  });
});
