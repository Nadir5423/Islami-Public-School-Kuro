/// <reference types="astro/client" />
type D1Database = any;
type R2Bucket = any;
interface Env { DB: D1Database; MEDIA: R2Bucket; ADMIN_PASSWORD_HASH?: string; SESSION_SECRET?: string; }
declare namespace App { interface Locals { runtime?: { env: Env }; } }
