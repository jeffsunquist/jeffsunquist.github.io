import liftedCrate from './lifted-crate.js';
import frictionNetForce from './friction-net-force.js';
import massWeightInertia from './mass-weight-inertia.js';
import hangingSign from './hanging-sign.js';
import elevatorScale from './elevator-scale.js';
import frictionCoefficients from './friction-coefficients.js';
import universalGravitation from './universal-gravitation.js';
import momentsBalance from './moments-balance.js';
import threeLegCyclist from './three-leg-cyclist.js';
import gokartMotion from './gokart-motion.js';
import freeFallDrop from './free-fall-drop.js';
import reactionBraking from './reaction-braking.js';
import positionTimeGraph from './position-time-graph.js';
import velocityTimeGraph from './velocity-time-graph.js';

// Order here is the order shown in the library and used for "Next problem":
// newest first (reverse chronological).
const problems = [
  velocityTimeGraph,
  positionTimeGraph,
  reactionBraking,
  freeFallDrop,
  gokartMotion,
  threeLegCyclist,
  momentsBalance,
  universalGravitation,
  frictionCoefficients,
  elevatorScale,
  hangingSign,
  massWeightInertia,
  frictionNetForce,
  liftedCrate,
];

export default problems;
