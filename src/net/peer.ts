// Direct phone-to-phone data channel (WebRTC). No relay server, so a few strict mobile networks will not connect.
import type { Signal } from './signal';
export type Link = { send(msg: unknown): void; onMessage: (msg: any) => void; onClose: () => void };
const config = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const gathered = (pc: RTCPeerConnection) => new Promise<void>(done => {
  if (pc.iceGatheringState === 'complete') return done();
  pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') done(); };
  setTimeout(done, 2500);
});
function wrap(pc: RTCPeerConnection, ch: RTCDataChannel): Link {
  let closed = false;
  const link: Link = { send: m => { if (ch.readyState === 'open' && ch.bufferedAmount < 200000) ch.send(JSON.stringify(m)); }, onMessage: () => {}, onClose: () => {} };
  const end = () => { if (!closed) { closed = true; link.onClose(); } };
  ch.onmessage = e => link.onMessage(JSON.parse(e.data));
  ch.onclose = end;
  pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) end(); };
  return link;
}
export async function host(signal: Signal, onGuest: (link: Link) => void) {
  const room = await signal.host();
  room.onPeer(async (_id, offer, reply) => {
    const pc = new RTCPeerConnection(config);
    pc.ondatachannel = e => { e.channel.onopen = () => onGuest(wrap(pc, e.channel)); };
    await pc.setRemoteDescription({ type: 'offer', sdp: offer });
    await pc.setLocalDescription(await pc.createAnswer());
    await gathered(pc);
    reply(pc.localDescription!.sdp);
  });
  return room;
}
export async function join(signal: Signal, code: string): Promise<Link> {
  const pc = new RTCPeerConnection(config), ch = pc.createDataChannel('game');
  await pc.setLocalDescription(await pc.createOffer());
  await gathered(pc);
  await pc.setRemoteDescription({ type: 'answer', sdp: await signal.join(code, pc.localDescription!.sdp) });
  return new Promise((ok, fail) => {
    const ready = () => ok(wrap(pc, ch));
    if (ch.readyState === 'open') ready(); else ch.onopen = ready;
    setTimeout(() => fail(new Error('Could not connect on this network')), 12000);
  });
}
