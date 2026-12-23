import consoleCover from './console-cover.webp?url';
import consoleFork from './console-fork.webp?url';
import transmitterLens from './transmitter-lens.webp?url';
import transmitterOpen from './transmitter-open.webp?url';

/**
 * Painted states of the devices, by interaction spot (assets-src/stillgrund/devices/devices.md). `closed` lies over the
 * device until its search is done, `open` from then on, `installed` once its part is in place. Boxes are scene pixels.
 */
export const devices = {
  'song-console': {
    closed: { src: consoleCover, box: [1233.8, 1140, 1513, 1302.2] },
    installed: { src: consoleFork, box: [1142.6, 1031.4, 1203.4, 1208.6] },
  },
  // Closed, the transmitter looks as it does in the scene.
  'lens-socket': {
    open: { src: transmitterOpen, box: [1060, 666.2, 1582.8, 982.6] },
    installed: { src: transmitterLens, box: [1300.6, 681.8, 1501.8, 881.8] },
  },
};
