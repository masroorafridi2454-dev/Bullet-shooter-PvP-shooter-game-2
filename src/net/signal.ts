// Introducing two phones to each other. After that, game data goes directly between them.
export type Room = { code: string; onPeer(cb: (id: string, offer: string, reply: (answer: string) => void) => void): void; close(): void };
export type Signal = { host(): Promise<Room>; join(code: string, offer: string): Promise<string> };
export const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
/** Same-browser signalling, used only by the automated test. */
export const localSignal: Signal = {
  async host() {
    const code = newCode(), bus = new BroadcastChannel(`room-${code}`);
    return { code, close: () => bus.close(), onPeer: cb => { bus.onmessage = e => cb(e.data.id, e.data.offer, answer => bus.postMessage({ to: e.data.id, answer })); } };
  },
  join(code, offer) {
    const bus = new BroadcastChannel(`room-${code}`), id = newCode();
    return new Promise((ok, fail) => {
      bus.onmessage = e => { if (e.data.to === id) ok(e.data.answer); };
      bus.postMessage({ id, offer });
      setTimeout(() => fail(new Error('No room with that code')), 8000);
    });
  },
};
