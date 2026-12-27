import React from "react";
import { AbsoluteFill, Audio, getInputProps, staticFile } from "remotion";
import { PickScene } from "./PickScene";
import { Subs } from "./Subs";

export const PickShort: React.FC = () => {
  const p = getInputProps() as { subs?: boolean; audio?: string };
  return (
    <AbsoluteFill>
      <PickScene />
      {p.subs !== false && <Subs />}
      <Audio src={staticFile(p.audio ?? "pick/voice.wav")} />
    </AbsoluteFill>
  );
};
