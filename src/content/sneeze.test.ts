import { describe, expect, it } from "vitest";
import {
  TOTAL_PLAYBACK_MS,
  getStageAtTime,
  sources,
  stages,
  stageStartTimes,
} from "./sneeze";

describe("sneeze content contract", () => {
  it("contains the complete ordered reflex sequence", () => {
    expect(stages.map((stage) => stage.id)).toEqual([
      "trigger",
      "signal",
      "inspiration",
      "compression",
      "release",
      "recovery",
    ]);
  });

  it("matches the deliberately slowed presentation duration", () => {
    expect(stages.reduce((sum, stage) => sum + stage.playbackMs, 0)).toBe(
      TOTAL_PLAYBACK_MS,
    );
    expect(stageStartTimes).toEqual([0, 9_000, 20_000, 31_000, 44_000, 62_000]);
  });

  it("resolves stage boundaries deterministically", () => {
    expect(getStageAtTime(0).stage.id).toBe("trigger");
    expect(getStageAtTime(9_000).stage.id).toBe("signal");
    expect(getStageAtTime(44_000).stage.id).toBe("release");
    expect(getStageAtTime(71_999).stage.id).toBe("recovery");
  });

  it("keeps every stage source-linked", () => {
    const ids = new Set(sources.map((source) => source.id));
    for (const stage of stages) {
      expect(stage.sourceIds.length).toBeGreaterThan(0);
      for (const sourceId of stage.sourceIds) {
        expect(ids.has(sourceId)).toBe(true);
      }
    }
  });

  it("uses valid source URLs", () => {
    for (const source of sources) {
      expect(() => new URL(source.url)).not.toThrow();
      expect(source.url).toMatch(/^https:\/\//);
    }
  });
});
