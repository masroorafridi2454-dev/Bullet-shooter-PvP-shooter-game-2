# Playing with friends

1. Firebase console > Authentication > Sign-in method: Anonymous must be on.
2. Firebase console > Realtime Database > Rules: replace everything with `database.rules.json`, then Publish.
3. Host the website (upload the web zip, or deploy this project to Vercel).
4. Open the site on both phones. Menu > Play with friends. One creates a room, the other types the code.

How it works: Firebase only introduces the phones (room code). Game data then goes directly between them (WebRTC).
The host's phone runs the match. Limits: the host can cheat; the match stops if the host leaves or switches apps;
no relay (TURN) server, so some mobile networks cannot connect.
