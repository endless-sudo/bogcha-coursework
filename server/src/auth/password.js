// Password hashing with bcrypt (bcryptjs is a pure-JS implementation, so it
// needs no native build tools on Windows). bcrypt applies a per-hash salt and
// is deliberately slow to resist brute-force attacks. We NEVER store plaintext.
import bcrypt from 'bcryptjs';

const COST = 12; // work factor (2^12 iterations)

export function hashPassword(plain) {
  return bcrypt.hash(plain, COST);
}

export function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}
