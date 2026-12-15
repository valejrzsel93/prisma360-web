// Función programada de Netlify: cada 30 minutos reintenta los avisos de correo pendientes.
export default async () => {
  const base = process.env.URL || process.env.DEPLOY_PRIME_URL;
  if (!base || !process.env.CRON_SECRET) return;
  await fetch(`${base}/api/notificaciones`, { method: 'POST', headers: { 'x-cron-secret': process.env.CRON_SECRET } });
};
export const config = { schedule: '*/30 * * * *' };
