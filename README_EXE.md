# Building the UA Volunteer System .exe

1. Copy `main.js` and `build_exe.bat` into your project root (`ua-volunteer-system\`, next to `package.json`).
2. Make sure Node.js 22.13 or newer is installed (`node -v`). This is required for the built-in `node:sqlite`.
3. Double-click `build_exe.bat`.
4. Find the installer and portable .exe in `ua-volunteer-system\dist\`.

## Required one-line change in backend/db/database.js
An installed app can't write inside its own folder, so point the database at the per-user folder the wrapper provides:

```js
import path from 'path';
const dbPath = process.env.UA_DATA_DIR
  ? path.join(process.env.UA_DATA_DIR, 'ua_volunteer.db')
  : path.join(__dirname, 'ua_volunteer.db');   // keep your existing default
```

Also make sure `server.js` reads `process.env.PORT` and serves `frontend/dist`.

## Notes
- The .exe is unsigned, so Windows SmartScreen may warn on first launch ("More info" then "Run anyway").
- Change the AES master key and JWT secret in `backend/config.js` before real deployment.
- If the build fails on `node:sqlite`, update Electron to the newest version (it must bundle Node 22.13+).
