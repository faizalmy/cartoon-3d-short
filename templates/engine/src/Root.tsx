import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bank/Bridge";

// Vertical Short and landscape long video from the same film; rename the ids for the film.
export const Root: React.FC = () => (
  <>
    <Composition id="Example" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="ExampleLong" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1920} height={1080} />
  </>
);
