<div align="center">

  <img src="https://raw.githubusercontent.com/Xchristech2/KING MD V4-ULTRA/main/assets/xd-logo.jpg" width="180" style="border-radius:16px;" />

  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=0,2,2,5,30&height=120&section=header&text=KING MD V4%20ULTRA&fontSize=42&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=WhatsApp%20Bot%20v1.2.0&descAlignY=60&descSize=18" width="100%"/>

  <img src="https://img.shields.io/badge/version-1.2.0-blueviolet?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  <img src="https://img.shields.io/badge/Node.js-20.x-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/Commands-255+-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  <img src="https://img.shields.io/badge/Made%20by-Chris%20Gaaju-FF6B6B?style=for-the-badge"/>
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge"/>

  <br><br>

  <b>A powerful, free, open-source WhatsApp bot with 255+ commands</b><br>
  <i>AI · Games · Utility · Group Management · Media · Search · and more</i>

  <br><br>

  ## 🔑 SESSION & SETUP

  <h3>🟢 Pair Site - Server 1</h3>

  <a href="https://gaaju-ultra-pair-ljtv.onrender.com/">
    <img src="https://img.shields.io/badge/PAIR%20SITE-SERVER%201-25D366?style=for-the-badge&logo=render&logoColor=white"/>
  </a>

  <br><br>

  <h3>🔵 Pair Site - Server 2</h3>

  <a href="https://gaaju-ultra-pair04.onrender.com/">
    <img src="https://img.shields.io/badge/PAIR%20SITE-SERVER%202-1E90FF?style=for-the-badge&logo=render&logoColor=white"/>
  </a>

  <br><br>

  <b>Generate your Session ID using any server below.</b>

  <br><br>

  <a href="https://gaaju-ultra-pair-ljtv.onrender.com/">
    <img src="https://img.shields.io/badge/GET%20SESSION-SERVER%201-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  </a>

  <br><br>

  <a href="https://gaaju-ultra-pair04.onrender.com/">
    <img src="https://img.shields.io/badge/GET%20SESSION-SERVER%202-1E90FF?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  </a>

  <br><br>

  ## 🚀 DEPLOY GAAJU ULTRA

  <a href="https://dashboard.heroku.com/new?template=https://github.com/Xchristech2/KING MD V4-ULTRA">
    <img src="https://img.shields.io/badge/DEPLOY%20TO-HEROKU-6762A6?style=for-the-badge&logo=heroku&logoColor=white"/>
  </a>

  <br><br>

  <a href="https://render.com/">
    <img src="https://img.shields.io/badge/DEPLOY%20TO-RENDER-000000?style=for-the-badge&logo=render&logoColor=white"/>
  </a>

  <br><br>

  <a href="https://dashboard.katabump.com/auth/login#google">
    <img src="https://img.shields.io/badge/DEPLOY%20TO-KATABUMP-FF6600?style=for-the-badge&logo=googlechrome&logoColor=white"/>
  </a>

  <br><br>

  <a href="https://bothosting.net/">
    <img src="https://img.shields.io/badge/DEPLOY%20TO-BOT%20HOSTING-1ABC9C?style=for-the-badge&logo=server&logoColor=white"/>
  </a>

  <br><br>

  <a href="https://railway.app/new">
    <img src="https://img.shields.io/badge/DEPLOY%20TO-RAILWAY-0B0D0E?style=for-the-badge&logo=railway&logoColor=white"/>
  </a>

  <br><br>

  <a href="https://fly.io/">
    <img src="https://img.shields.io/badge/DEPLOY%20TO-FLY.IO-8B5CF6?style=for-the-badge&logo=flydotio&logoColor=white"/>
  </a>

  <br><br>

  ## 🔗 IMPORTANT LINKS

  📡 Telegram Channel:<br>

  <a href="https://t.me/chrisgaajutechs">
    <img src="https://img.shields.io/badge/TELEGRAM-CHANNEL-2CA5E0?style=for-the-badge&logo=telegram&logoColor=white"/>
  </a>

  <br><br>

  📢 WhatsApp Channel:<br>

  <a href="https://whatsapp.com/channel/0029VbBvGgyFsn0alyIDjw0z">
    <img src="https://img.shields.io/badge/WHATSAPP-CHANNEL-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  </a>

  <br><br>

  💬 WhatsApp Group:<br>

  <a href="https://chat.whatsapp.com/LBSpCo12ElQ6zQKG9fgDBQ">
    <img src="https://img.shields.io/badge/WHATSAPP-GROUP-25D366?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  </a>

  <br><br>

  🤖 WhatsApp Chat:<br>

  <a href="https://chat.whatsapp.com/E4SnKL0H0gxL7aGvqAwB9L">
    <img src="https://img.shields.io/badge/WHATSAPP-CHAT-128C7E?style=for-the-badge&logo=whatsapp&logoColor=white"/>
  </a>

</div>

---

## KING MD APP ↔ BOT SERVER API

This deployment now runs the WhatsApp bot server and the pairing API in the same Render/Railway service. The KING MD app sends a pairing request to `POST /api/pair`; the server starts the existing Baileys bot process, waits for the genuine code returned by WhatsApp, and sends that code back to the app. The server does not invent pairing codes.

### Required configuration

- `PAIR_BRIDGE_KEY`: set the same long random value in the app and every bot server.
- `DATA_DIR`: persistent disk directory (`/var/data` on the included Render template).
- `MAX_BOTS`: maximum simultaneous WhatsApp bot processes on this instance. Default: 5; choose a value appropriate for the instance's RAM.
- `PORT`: provided automatically by Render/Railway.

### API routes

- `GET /api/health` — public health check.
- `POST /api/pair` — authenticated genuine 8-digit WhatsApp pairing request (`phoneNumber`, digits only).
- `GET /api/status?numbers=...` — authenticated per-number bot status.
- `GET /api/count` — authenticated capacity and active bot count.

Every phone number receives a separate persistent session directory under `DATA_DIR/sessions`. Mount persistent storage before production use or WhatsApp credentials will be lost when the host replaces the container. Deploy additional copies of this service to add capacity, then add each public HTTPS URL to the app's server list.

**QR pairing note:** this server integration exposes the 8-digit pairing-code flow. The QR API returns an explicit not-enabled response; it does not fabricate a QR image. The app's code-pairing path is the supported path in this build.

## KING MD pairing gateway integration

- WhatsApp connections are started per phone number by the server gateway; each account gets its own persistent auth directory.
- Pairing requests return the genuine WhatsApp code only. No session ID is generated or forwarded to the app engine.
- The WhatsApp Web client profile is set to **Safari on macOS** (`Browsers.macOS("Safari")`).
- The bot emits a machine-readable `KINGMD_PAIRING_CODE` event containing only the real pairing code, and `KINGMD_EVENT:CONNECTED` only after WhatsApp reports an open connection.
- Deploy with persistent storage mounted at `/var/data` on Render, or an equivalent persistent volume on Railway. Set the same private `PAIR_BRIDGE_KEY` on the app and server.

Pairing is not considered connected merely because a code was generated. The server reports `online` only after the WhatsApp socket reaches the `open` state.



## Pairing bridge (`bridge.pair.js`)

`bridge.pair.js` is the code-only contract between this bot server and the KING MD app. The server starts the WhatsApp worker, waits for Baileys to return a genuine pairing code, validates it, and returns the formatted code to the app. The API response never includes a session ID, session directory, or authentication credentials. Configure the same `PAIR_BRIDGE_KEY` on the app and this server.
