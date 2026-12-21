// Saving. Two modes:
// - Shared: Firebase (Firestore) behind a workspace password, when firebase-config.js is filled in.
// - This device only: the browser's localStorage, until then.
// Both hand the app the same thing: { people, houses, plans, settings } and put/remove.
import { firebaseConfig } from './firebase-config.js';

export const COLLS = ['people', 'houses', 'plans'];
export const shared = !!firebaseConfig;
const EMAIL_DOMAIN = 'workspaces.example.com';
const LOCAL_KEY = 'hba-data-v1';

// ── Local mode ──
function localStore(onChange) {
  let data;
  try { data = JSON.parse(localStorage.getItem(LOCAL_KEY)) || null; } catch { data = null; }
  if (!data) data = { people: [], houses: [], plans: [], settings: null, empty: true };
  const save = () => { delete data.empty; localStorage.setItem(LOCAL_KEY, JSON.stringify(data)); };
  queueMicrotask(() => onChange(data, { fromServer: true }));
  return {
    mode: 'local',
    put(coll, obj) {
      if (coll === 'settings') data.settings = obj;
      else {
        const i = data[coll].findIndex((x) => x.id === obj.id);
        if (i >= 0) data[coll][i] = obj; else data[coll].push(obj);
      }
      save();
    },
    remove(coll, id) { data[coll] = data[coll].filter((x) => x.id !== id); save(); },
  };
}

// ── Shared mode ──
let fb = null;
async function firebase() {
  if (fb) return fb;
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'),
  ]);
  const app = initializeApp(firebaseConfig);
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  fb = { auth, fs, db, a: auth.getAuth(app) };
  return fb;
}

export const emailFor = (key) => `${key}@${EMAIL_DOMAIN}`;

// Calls back with the signed-in workspace key, or null when this device needs the password.
export async function watchSignIn(key, cb) {
  const { auth, a } = await firebase();
  auth.onAuthStateChanged(a, (user) => cb(user && user.email === emailFor(key) ? key : null));
}

export async function signIn(key, password) {
  const { auth, a } = await firebase();
  await auth.signInWithEmailAndPassword(a, emailFor(key), password);
}

export async function signOutShared() {
  const { auth, a } = await firebase();
  await auth.signOut(a);
}

async function sharedStore(key, onChange, onError) {
  const { fs, db } = await firebase();
  const base = ['workspaces', key];
  const data = { people: [], houses: [], plans: [], settings: null };
  const loaded = new Set();
  let fromServer = false;
  const emit = () => { if (loaded.size === COLLS.length + 1) onChange(data, { fromServer }); };
  const note = (name, snap) => { loaded.add(name); if (!snap.metadata.fromCache) fromServer = true; emit(); };
  COLLS.forEach((c) =>
    fs.onSnapshot(fs.collection(db, ...base, c), { includeMetadataChanges: true }, (q) => {
      data[c] = q.docs.map((d) => ({ ...d.data(), id: d.id }));
      note(c, q);
    }, onError));
  fs.onSnapshot(fs.doc(db, ...base, 'meta', 'settings'), { includeMetadataChanges: true }, (s) => {
    data.settings = s.exists() ? s.data() : null;
    note('settings', s);
  }, onError);
  const ref = (coll, id) => (coll === 'settings' ? fs.doc(db, ...base, 'meta', 'settings') : fs.doc(db, ...base, coll, id));
  const clean = (obj) => JSON.parse(JSON.stringify(obj, (k, v) => (k === 'id' ? undefined : v)));
  return {
    mode: 'shared',
    put(coll, obj) { fs.setDoc(ref(coll, obj.id), clean(obj)).catch(onError); },
    remove(coll, id) { fs.deleteDoc(ref(coll, id)).catch(onError); },
  };
}

export async function openStore({ key, onChange, onError }) {
  return shared ? sharedStore(key, onChange, onError) : localStore(onChange);
}
