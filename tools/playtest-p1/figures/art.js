/** The painted parts of the speaking figures. */
import horn from './horn.webp';
import pipBody from './pip-body.webp';
import pipRotorLeft from './pip-rotor-left.webp';
import pipRotorRight from './pip-rotor-right.webp';
import rankeArmLeft from './ranke-arm-left.webp';
import rankeArmRight from './ranke-arm-right.webp';
import rankeBody from './ranke-body.webp';
import rankeHead from './ranke-head.webp';
import registerArmLeft from './register-arm-left.webp';
import registerArmRight from './register-arm-right.webp';
import registerBody from './register-body.webp';
import registerHead from './register-head.webp';

export const art = { horn, pipBody, pipRotorLeft, pipRotorRight, rankeArmLeft, rankeArmRight, rankeBody, rankeHead, registerArmLeft, registerArmRight, registerBody, registerHead };

/** Which parts each figure is built from. Schwelle is drawn in code and the crystal is part of its room. */
export const partsOf = {
  horn: [horn],
  ship: [horn],
  pip: [pipBody, pipRotorLeft, pipRotorRight],
  ranke: [rankeBody, rankeHead, rankeArmLeft, rankeArmRight],
  register: [registerBody, registerHead, registerArmLeft, registerArmRight],
};
