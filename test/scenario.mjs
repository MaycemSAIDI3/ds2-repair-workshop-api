// Scénario de test de l'énoncé (User Story) + règles d'accès, contre l'API locale.
// Lancer l'API (npm run start:dev) puis : npm run test:scenario
import { readFileSync } from 'node:fs';
const envFile = process.argv[2] ?? '.env';
const env = Object.fromEntries(
  readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const BASE = 'http://localhost:3000';
const run = Date.now();
let ok = 0,
  fail = 0;
async function call(method, path, body, token) {
  const r = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await r.json();
  } catch {}
  return { status: r.status, data };
}
function check(label, cond, extra = '') {
  cond ? ok++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra ? '  -> ' + extra : ''}`);
}
for (let i = 0; i < 40; i++) {
  try {
    await fetch(BASE + '/parts');
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}

// 1. Je crée un compte Technicien
const techEmail = `tech${run}@atelier.local`;
let r = await call('POST', '/auth/register', {
  email: techEmail,
  username: `tech${run}`,
  password: 'tech123456',
});
check(
  '1. Register technician (no role given) -> 201, role TECH',
  r.status === 201 && r.data.role === 'TECH',
  `${r.status} ${JSON.stringify(r.data)}`,
);
check('   Password not in response', !('password' in (r.data ?? {})));

// 2. Login -> token
r = await call('POST', '/auth/login', { email: techEmail, password: 'tech123456' });
const tech = r.data?.access_token;
check('2. Technician login -> token', r.status === 200 && !!tech, `${r.status}`);
const payload = JSON.parse(Buffer.from(tech.split('.')[1], 'base64url').toString());
check(
  '   Token holds id + role',
  payload.sub > 0 && payload.role === 'TECH',
  JSON.stringify(payload),
);

// Extra rule checks
r = await call('POST', '/auth/register', {
  email: `x${run}@a.local`,
  username: `x${run}`,
  password: 'abcdef',
  role: 'ADMIN',
});
check('   Anonymous cannot register an ADMIN -> 403', r.status === 403, `${r.status}`);
r = await call(
  'POST',
  '/auth/register',
  { email: `y${run}@a.local`, username: `y${run}`, password: 'abcdef', role: 'ADMIN' },
  tech,
);
check('   Tech cannot register an ADMIN -> 403', r.status === 403, `${r.status}`);
r = await call('GET', '/parts');
check('   No token -> 401', r.status === 401, `${r.status}`);
r = await call('GET', '/users/profile', null, tech);
check('   Tech on /users/profile -> 403', r.status === 403, `${r.status}`);

// 3. Tech essaie de créer "Écran OLED" -> 403
const partName = `Écran OLED ${run}`;
r = await call('POST', '/parts', { name: partName, stock: 10, price: 89.9 }, tech);
check('3. Tech creates part -> 403 Forbidden', r.status === 403, `${r.status}`);

// 4. Login Admin
r = await call('POST', '/auth/login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });
const admin = r.data?.access_token;
check('4. Admin login -> token', r.status === 200 && !!admin, `${r.status}`);
r = await call('GET', '/users/profile', null, admin);
check(
  '   Admin /users/profile -> 200, no password',
  r.status === 200 && r.data.role === 'ADMIN' && !('password' in r.data),
  JSON.stringify(r.data),
);
r = await call(
  'POST',
  '/auth/register',
  { email: `adm${run}@a.local`, username: `adm${run}`, password: 'abcdef', role: 'ADMIN' },
  admin,
);
check(
  '   Admin can create another ADMIN -> 201',
  r.status === 201 && r.data.role === 'ADMIN',
  `${r.status}`,
);

// 5. Admin crée la pièce (stock 10)
r = await call('POST', '/parts', { name: partName, stock: 10, price: 89.9 }, admin);
const partId = r.data?.id;
check(
  '5. Admin creates "Écran OLED" stock 10 -> 201',
  r.status === 201 && r.data.stock === 10,
  `${r.status}`,
);

// 6. Tech enregistre un iPhone cassé
r = await call(
  'POST',
  '/devices',
  { serialNumber: `IPH-${run}`, brand: 'Apple', model: 'iPhone 13' },
  tech,
);
const deviceId = r.data?.id;
check(
  '6. Tech registers broken iPhone -> 201, PENDING, grade NONE',
  r.status === 201 && r.data.status === 'PENDING' && r.data.grade === 'NONE',
  `${r.status} ${JSON.stringify(r.data)}`,
);

// Admin cannot create an intervention
r = await call('POST', '/interventions', { deviceId, description: 'x', partIds: [partId] }, admin);
check('   Admin creates intervention -> 403', r.status === 403, `${r.status}`);

// 7. Tech crée une intervention avec 1 Écran OLED
r = await call(
  'POST',
  '/interventions',
  { deviceId, description: "Remplacement de l'écran", partIds: [partId] },
  tech,
);
const intv = r.data;
check(
  '7. Tech creates intervention with 1 OLED -> 201',
  r.status === 201,
  `${r.status} ${JSON.stringify(r.data)}`,
);

// Résultat attendu
check(
  '=> Intervention signed by the technician id',
  intv?.technician?.id === payload.sub,
  `technician.id=${intv?.technician?.id}`,
);
r = await call('GET', `/devices/${deviceId}`, null, tech);
check('=> iPhone is now REPAIRING', r.data?.status === 'REPAIRING', r.data?.status);
r = await call('GET', '/parts', null, admin);
const stock = r.data.find((p) => p.id === partId)?.stock;
check('=> Admin sees 9 screens left', stock === 9, `stock=${stock}`);

// Transaction / error cases
r = await call(
  'POST',
  '/interventions',
  { deviceId, description: 'Trop de pièces', partIds: Array(20).fill(partId) },
  tech,
);
check('   Not enough stock -> 400', r.status === 400, `${r.status} ${r.data?.message}`);
r = await call('GET', '/parts', null, admin);
check(
  '   Stock unchanged after failed intervention (rollback)',
  r.data.find((p) => p.id === partId)?.stock === 9,
);
r = await call('GET', '/interventions', null, tech);
check('   GET /interventions leaks no password', !JSON.stringify(r.data).includes('password'));

// Other endpoints
r = await call('PATCH', `/parts/${partId}`, { stock: 15, price: 79.9 }, admin);
check('   Admin PATCH part -> 200', r.status === 200 && r.data.stock === 15, `${r.status}`);
r = await call('PATCH', `/parts/999999`, { stock: 1 }, admin);
check('   PATCH unknown part -> 404', r.status === 404, `${r.status}`);
r = await call('PATCH', `/devices/${deviceId}/status`, { status: 'READY', grade: 'A' }, tech);
check(
  '   Tech sets device READY / grade A',
  r.status === 200 && r.data.status === 'READY' && r.data.grade === 'A',
  `${r.status}`,
);
r = await call('DELETE', `/devices/${deviceId}`, null, tech);
check('   Tech DELETE device -> 403', r.status === 403, `${r.status}`);
r = await call('DELETE', `/devices/999999`, null, admin);
check('   Admin DELETE unknown device -> 404', r.status === 404, `${r.status}`);
r = await call('POST', '/parts', { name: `Batterie ${run}`, stock: 3, price: 20 }, admin);
r = await call('DELETE', `/parts/${r.data.id}`, null, admin);
check('   Admin DELETE unused part -> 200', r.status === 200, `${r.status}`);

console.log(`\n${ok} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
