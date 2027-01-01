import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getDatabase, ref, set, get, onValue, onChildAdded, onDisconnect, remove } from 'firebase/database';
import { Signal, newCode } from './signal';
// A web config identifies the project; it is meant to be public. Access is controlled by database.rules.json.
const app = initializeApp({
  apiKey: 'AIzaSyA7F5WkCXDGoYx0JhKHDuz-QQ5kgM1TWdM', authDomain: 'bullet-shooter-pvp-shooter.firebaseapp.com', projectId: 'bullet-shooter-pvp-shooter',
  appId: '1:867379315879:web:70118c169a365117c2c782', databaseURL: 'https://bullet-shooter-pvp-shooter-default-rtdb.asia-southeast1.firebasedatabase.app',
});
const db = getDatabase(app);
const login = async () => { const auth = getAuth(app); await auth.authStateReady(); return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid; };
export const firebaseSignal: Signal = {
  async host() {
    const uid = await login(), code = newCode(), room = ref(db, `rooms/${code}`);
    await set(room, { host: uid, created: Date.now() });
    await onDisconnect(room).remove();
    return {
      code, close: () => void remove(room),
      onPeer: cb => void onChildAdded(ref(db, `rooms/${code}/peers`), s => cb(s.key!, s.val().offer, answer => void set(ref(db, `rooms/${code}/peers/${s.key}/answer`), answer))),
    };
  },
  async join(code, offer) {
    const uid = await login();
    if (!(await get(ref(db, `rooms/${code}/host`))).exists()) throw new Error('No room with that code');
    const mine = ref(db, `rooms/${code}/peers/${uid}`);
    await remove(mine); await set(mine, { offer });
    return new Promise((ok, fail) => {
      const stop = onValue(ref(db, `rooms/${code}/peers/${uid}/answer`), s => { if (s.exists()) { stop(); ok(s.val()); } });
      setTimeout(() => fail(new Error('The host did not answer')), 15000);
    });
  },
};
