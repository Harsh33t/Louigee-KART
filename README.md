# LOUIGEE KART

Created by Harsheet Dwivedi. 
Link - https://louigee-kart.vercel.app/

LOUIGEE KART is a browser-based 3D kart racer with procedural visuals, arcade
drifting, items, AI racers, two race modes, and a local championship-points
total. Completed races also keep separate personal-best finish and lap times for
Grand Prix and Coastline Sprint, with record improvements called out on the
results board.

## Play locally

```bash
npm ci
npm run dev -- --host 127.0.0.1 --port 4174
```

Open `http://127.0.0.1:4174/` in a modern desktop browser.

Run the regression tests with `npm test`.

## Race modes

- Grand Prix — 3 laps
- Coastline Sprint — 1 lap

Finish as high as possible to earn championship points. The total is stored
locally in your browser. Your fastest completed race and lap are also saved per
mode on this device, along with completed-race count and best finishing place.
These records use browser storage and remain available across sessions when the
browser permits local storage; races still work normally when storage is blocked.

