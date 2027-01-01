// Google or guest sign-in, and a cloud copy of the profile for Google players.
import { getAuth, GoogleAuthProvider, linkWithPopup, signInWithPopup, signOut } from 'firebase/auth';
import { getDatabase, ref, get, set } from 'firebase/database';
import './firebase-signal';
import { profile, store, onStore } from '../meta/profile';
const auth = getAuth();
const google = () => auth.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser : null;
export const whoami = async () => { await auth.authStateReady(); return google()?.email ?? null; };
const save = () => { const u = google(); if (u) void set(ref(getDatabase(), `users/${u.uid}/profile`), JSON.stringify(profile)); };
onStore(save);
/** Keeps whichever progress is further ahead: this phone's or the cloud's. */
async function sync() {
  const u = google();
  if (!u) return;
  const cloud = await get(ref(getDatabase(), `users/${u.uid}/profile`));
  if (cloud.exists()) { const theirs = JSON.parse(cloud.val()); if (theirs.xp > profile.xp) Object.assign(profile, theirs); }
  store();
}
export async function googleSignIn() {
  const provider = new GoogleAuthProvider();
  try {
    if (auth.currentUser?.isAnonymous) await linkWithPopup(auth.currentUser, provider); // keeps the guest account
    else await signInWithPopup(auth, provider);
  } catch (e) {
    if ((e as { code?: string }).code !== 'auth/credential-already-in-use') throw e;
    await signInWithPopup(auth, provider);
  }
  await sync();
}
export const leave = () => signOut(auth);
