import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { atender } from './api.mjs';

const db = new PrismaClient();
const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, DATABASE_URL } = process.env;
if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !DATABASE_URL) throw Error('Configure as variáveis do backend.');
if (SUPABASE_PUBLISHABLE_KEY.startsWith('sb_secret_') || (SUPABASE_PUBLISHABLE_KEY.split('.')[1] && JSON.parse(Buffer.from(SUPABASE_PUBLISHABLE_KEY.split('.')[1], 'base64url')).role !== 'anon')) throw Error('Use uma chave pública do Supabase.');
const [role] = await db.$queryRaw`SELECT current_user::text AS nome, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user`;
if (role?.nome !== 'floraweb_api' || role.rolsuper || role.rolbypassrls) throw Error('Use a conexão restrita floraweb_api.');
const mime = { '.html':'text/html', '.js':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.css':'text/css', '.webp':'image/webp', '.ico':'image/x-icon', '.jpeg':'image/jpeg' };
http.createServer(async (req,res) => {
    const json = (status,data) => {
        res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store' });
        res.end(JSON.stringify(data, (_,v) => typeof v === 'bigint' ? String(v) : v));
    };
    try {
        const url = new URL(req.url,'http://localhost');
        if (url.pathname === '/vendor/supabase.js') {
            const sdk = await readFile(new URL('./node_modules/@supabase/supabase-js/dist/umd/supabase.js',import.meta.url));
            res.writeHead(200,{'Content-Type':'text/javascript'}); return res.end(sdk);
        }
        if (!url.pathname.startsWith('/api/')) {
            const path = url.pathname === '/' ? '/index.html' : url.pathname;
            if (!/^\/(?:[\w-]+\.html|assets\/(?:[\w-]+\/)*[\w.%-]+\.(?:png|svg|ico|jpe?g|webp|js|css))$/i.test(path)) return json(404,{ erro:'Página indisponível.' });
            const file = await readFile(new URL('..'+path,import.meta.url));
            res.writeHead(200, { 'Content-Type': mime[extname(path).toLowerCase()] || 'application/octet-stream' });
            return res.end(file);
        }
        if (url.pathname === '/api/config') return json(200,{ url:SUPABASE_URL, chave:SUPABASE_PUBLISHABLE_KEY });
        let usuario = null;
        if (req.headers.authorization) {
            const auth = await fetch(new URL('/auth/v1/user', SUPABASE_URL), { headers: {
                apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: req.headers.authorization } });
            if (!auth.ok) return json(auth.status >= 500 ? 503 : 401,{ erro:'Sessão indisponível. Entre novamente.' });
            usuario = await auth.json();
            if (!usuario.id) return json(401,{ erro:'Sessão inválida.' });
        }
        if (!usuario && (req.method !== 'GET' || url.pathname.startsWith('/api/perfil'))) return json(401,{erro:'Entre na sua conta para continuar.'});
        const partes = []; let tamanho = 0;
        for await (const parte of req) {
            tamanho += parte.length;
            if (tamanho > 32000) return json(413,{erro:'Conteúdo muito longo.'});
            partes.push(parte);
        }
        let input;
        try { input = JSON.parse(Buffer.concat(partes).toString() || '{}'); } catch { return json(400,{erro:'JSON inválido.'}); }
        if (!input || typeof input !== 'object' || Array.isArray(input)) return json(400,{erro:'Dados inválidos.'});
        const resultado = await db.$transaction(async tx => {
            await tx.$queryRaw`SELECT set_config('request.jwt.claim.sub', ${usuario?.id || ''}, true), set_config('flora.admin', ${usuario?.app_metadata?.flora_admin === true ? '1' : '0'}, true) as admin`;
            return atender(tx,usuario,req.method,url,input);
        });
        json(200,resultado);
    } catch (e) {
        const status = e.status || (['ENOENT','P2025','P2003'].includes(e.code) ? 404 : 500);
        json(status,{ erro:e.status ? e.message : status===404 ? 'Recurso não encontrado.' : 'Serviço indisponível. Tente novamente.' });
    }
}).listen(Number(process.env.PORT || 3001));

