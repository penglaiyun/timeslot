import { Sequence } from 'remotion';
import { FPS } from './styles/theme';
import { TitleScene } from './scenes/TitleScene';
import { ProblemScene } from './scenes/ProblemScene';
import { RequirementsScene } from './scenes/RequirementsScene';
import { DesignScene } from './scenes/DesignScene';
import { TechStackScene } from './scenes/TechStackScene';
import { DevProcessScene } from './scenes/DevProcessScene';
import { DashboardScene } from './scenes/DashboardScene';
import { TimerScene } from './scenes/TimerScene';
import { ReportsScene } from './scenes/ReportsScene';
import { EndScene } from './scenes/EndScene';

// 3 minutes = 180 seconds = 5400 frames at 30 FPS
const scenes = [
  { Component: TitleScene, duration: 10 },       // 0:00 - 0:10
  { Component: ProblemScene, duration: 18 },      // 0:10 - 0:28
  { Component: RequirementsScene, duration: 18 }, // 0:28 - 0:46
  { Component: DesignScene, duration: 20 },       // 0:46 - 1:06
  { Component: TechStackScene, duration: 15 },    // 1:06 - 1:21
  { Component: DevProcessScene, duration: 22 },   // 1:21 - 1:43
  { Component: DashboardScene, duration: 22 },    // 1:43 - 2:05
  { Component: TimerScene, duration: 22 },        // 2:05 - 2:27
  { Component: ReportsScene, duration: 20 },      // 2:27 - 2:47
  { Component: EndScene, duration: 13 },          // 2:47 - 3:00
];

export const Video: React.FC = () => {
  let offset = 0;

  return (
    <>
      {scenes.map((scene, i) => {
        const from = offset;
        offset += scene.duration * FPS;
        const durationInFrames = scene.duration * FPS;

        return (
          <Sequence key={i} from={from} durationInFrames={durationInFrames}>
            <scene.Component />
          </Sequence>
        );
      })}
    </>
  );
};
