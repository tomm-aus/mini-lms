import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { retryWhenRateLimited } from "@/lib/supabase/auth-availability";

const limited = { error: { status: 429 } };
const accepted = { error: null };

describe("retryWhenRateLimited", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const run = async (attempt: () => Promise<object>) => {
    const result = retryWhenRateLimited(
      attempt as () => Promise<typeof limited>,
    );
    await vi.runAllTimersAsync();
    return result;
  };

  it("waits and tries again", async () => {
    const attempt = vi
      .fn()
      .mockResolvedValueOnce(limited)
      .mockResolvedValue(accepted);
    expect(await run(attempt)).toEqual(accepted);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it("gives up after four attempts", async () => {
    const attempt = vi.fn().mockResolvedValue(limited);
    expect(await run(attempt)).toEqual(limited);
    expect(attempt).toHaveBeenCalledTimes(4);
  });

  it("does not repeat other errors", async () => {
    const attempt = vi.fn().mockResolvedValue({ error: { status: 400 } });
    await run(attempt);
    expect(attempt).toHaveBeenCalledTimes(1);
  });
});
