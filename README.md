# LosPerris Help — Dashboard 

Panel web (Next.js) para configurar el bot Discord LosPerris Help.

## Setup

1. Copia `.env.example` → `.env.local` y completa:

```env
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_BOT_TOKEN=
DISCORD_REDIRECT_URI=http://localhost:3000/api/auth/callback
SESSION_SECRET=una-cadena-larga-de-al-menos-32-caracteres
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

2. En [Discord Developer Portal](https://discord.com/developers/applications) → OAuth2 → Redirects, añade la misma `DISCORD_REDIRECT_URI`.

3. Usa la **misma** Supabase del bot (`SUPABASE_URL` + service role o la key que use el bot).

```bash
npm install
npm run dev
```

Abre http://localhost:3000 → Entrar con Discord.

## Producción (Vercel + helpbot.losperris.dev)

1. DNS: CNAME `helpbot` → `cname.vercel-dns.com` (o el que indique Vercel).
2. En Vercel → Project → Settings → Environment Variables, pega las de `.env.vercel.local` (o créalas una a una).
3. Domains → añade `helpbot.losperris.dev`.
4. En Discord Developer Portal → OAuth2 → Redirects, añade:
   `https://helpbot.losperris.dev/api/auth/callback`
5. En el bot: `DASHBOARD_URL=https://helpbot.losperris.dev` y reinicia.

## Qué incluye

- OAuth Discord + selector de servidores (Manage Guild + bot presente)
- Moderación, warns, antispam, logs, idioma
- Editor de textos/embeds (warn, ban, kick, timeout, unwarn, unban, auto-ban)
- Tickets (editar paneles), verificación, confessions, TTS, temp voice
- Operaciones (warns / mod actions / giveaways / polls)
- Plantillas de embed guardadas en `guilds.settings`

Los cambios se escriben en `guilds.settings`; el bot las lee en runtime.
