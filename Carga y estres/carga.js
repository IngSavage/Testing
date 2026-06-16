import { escenarioCompleto, setupAdmin } from './flujo.js';

export const options = {
  stages: [
    { duration: '10s', target: 50 },   // calentamiento
    { duration: '20s', target: 50 },  // tráfico alto
    { duration: '3m', target: 50 },  // Mantenemos los 50 usuarios por 3 minutos
    { duration: '3s', target: 0 },   // Bajada y liberación
  ],
  thresholds: {
    // La prueba fallará si más del 5% de las peticiones dan error
    http_req_failed: ['rate<0.05'], 
    // El 95% de las peticiones deben responder en menos de 2 segundos (2000 ms)
    http_req_duration: ['p(95)<2000'], 
  },
};

export function setup() {
  return setupAdmin();
}
export default function (data) {
  escenarioCompleto(data);
}