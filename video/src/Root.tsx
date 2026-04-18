import { Composition, registerRoot } from 'remotion';
import { Video } from './Video';
import { FPS, WIDTH, HEIGHT } from './styles/theme';

const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="TimeSlot"
        component={Video}
        durationInFrames={180 * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
      />
    </>
  );
};

registerRoot(RemotionRoot);
