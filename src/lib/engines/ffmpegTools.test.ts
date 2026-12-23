import test from "node:test";
import assert from "node:assert/strict";
import {
  MEDIA_TOOL_CONFIGS,
  buildFfmpegArgs,
  parseTimestampSeconds,
} from "./ffmpegTools";

test("parseTimestampSeconds supports seconds, MM:SS and HH:MM:SS", () => {
  assert.equal(parseTimestampSeconds("15"), 15);
  assert.equal(parseTimestampSeconds("01:30"), 90);
  assert.equal(parseTimestampSeconds("01:02:03"), 3723);
  assert.throws(() => parseTimestampSeconds("bad"));
});

test("buildFfmpegArgs produces valid commands for all 11 media tools", () => {
  const ids = Object.keys(MEDIA_TOOL_CONFIGS) as Array<keyof typeof MEDIA_TOOL_CONFIGS>;
  assert.equal(ids.length, 11);

  assert.deepEqual(
    buildFfmpegArgs("mute-video", "in.mp4", "out.mp4"),
    ["-i", "in.mp4", "-c:v", "copy", "-an", "out.mp4"]
  );

  assert.ok(
    buildFfmpegArgs("trim-video", "in.mp4", "out.mp4", {
      startTime: "00:00:05",
      endTime: "00:00:15",
    }).includes("-to")
  );

  assert.throws(() =>
    buildFfmpegArgs("trim-audio", "in.mp3", "out.mp3", {
      startTime: "20",
      endTime: "10",
    })
  );

  for (const id of ids) {
    const args = buildFfmpegArgs(id, "input.dat", "output.dat", {
      startTime: "0",
      endTime: "5",
    });
    assert.ok(args.includes("-i"));
    assert.equal(args[args.length - 1], "output.dat");
  }
});
