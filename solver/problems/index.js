import liftedCrate from './lifted-crate.js';
import frictionNetForce from './friction-net-force.js';
import massWeightInertia from './mass-weight-inertia.js';
import hangingSign from './hanging-sign.js';
import elevatorScale from './elevator-scale.js';
import frictionCoefficients from './friction-coefficients.js';
import universalGravitation from './universal-gravitation.js';
import momentsBalance from './moments-balance.js';

// Order here is the order shown in the library and used for "Next problem".
const problems = [
  liftedCrate,
  frictionNetForce,
  massWeightInertia,
  hangingSign,
  elevatorScale,
  frictionCoefficients,
  universalGravitation,
  momentsBalance,
];

export default problems;
