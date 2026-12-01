// Prueba de carga del campus con k6 (https://k6.io). Simula alumnos reales: cada uno ingresa UNA vez y
// después navega varias pantallas con pausas de lectura.
//
//   k6 run -e BASE_URL=https://staging.tu-dominio.com -e USUARIOS="carga0001:ClaveDePrueba1,carga0002:ClaveDePrueba1" \
//          -e VUS=300 loadtest/campus.js
//
// ⚠ Correrlo SOLO contra un entorno de ensayo (staging) con datos de prueba, nunca contra producción.
// ⚠ En staging definir LIMITE_LOGIN_TOTAL_IP=100000: toda la carga sale desde una misma IP y, con el tope
//   normal (600 intentos por 15 min), el propio sistema bloquearía la prueba.
// Generar cuentas de prueba: npm run db:seed-carga -- --cantidad=500 --confirmo-que-no-es-produccion

import http from "k6/http";
import { check, sleep } from "k6";

const BASE = (__ENV.BASE_URL || "").replace(/\/$/, "");
if (!BASE) throw new Error("Falta -e BASE_URL=https://...");
const VUS = Number(__ENV.VUS || 200);
const CUENTAS = (__ENV.USUARIOS || "").split(",").filter(Boolean).map((c) => c.split(":"));
if (CUENTAS.length === 0) throw new Error('Falta -e USUARIOS="usuario:clave,usuario2:clave2"');

export const options = {
  scenarios: {
    alumnos: {
      executor: "ramping-vus",
      startVUs: 0,
      stages: [
        { duration: "2m", target: VUS }, // subida gradual
        { duration: "5m", target: VUS }, // carga sostenida
        { duration: "1m", target: 0 },
      ],
      gracefulRampDown: "30s",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{tipo:pagina}": ["p(95)<800"], // 95 % de las pantallas en menos de 0,8 s
    "http_req_duration{tipo:login}": ["p(95)<3000"],
    checks: ["rate>0.99"],
  },
};

const PAGINAS = ["/alumno", "/alumno/carnet", "/alumno/notificaciones", "/alumno/certificados"];

function ingresar(usuario, clave) {
  const csrf = http.get(`${BASE}/api/auth/csrf`, { tags: { tipo: "login" } }).json("csrfToken");
  const res = http.post(
    `${BASE}/api/auth/callback/credentials`,
    { csrfToken: csrf, username: usuario, password: clave, callbackUrl: BASE, json: "true" },
    { tags: { tipo: "login" } }
  );
  return check(res, { "login exitoso": (r) => r.status === 200 && !String(r.url).includes("error") });
}

export default function () {
  const [usuario, clave] = CUENTAS[(__VU - 1) % CUENTAS.length];
  if (!ingresar(usuario, clave)) {
    sleep(10);
    return;
  }
  for (let i = 0; i < 15; i++) {
    const ruta = PAGINAS[Math.floor(Math.random() * PAGINAS.length)];
    const r = http.get(`${BASE}${ruta}`, { tags: { tipo: "pagina" } });
    check(r, { "pantalla carga (200, sin volver al login)": (x) => x.status === 200 && !String(x.url).includes("/login") });
    sleep(3 + Math.random() * 5); // el alumno lee antes de seguir
  }
}
