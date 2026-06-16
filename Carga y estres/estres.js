import { escenarioCompleto, setupAdmin } from './flujo.js';

export const options = {
  stages: [
    { duration: '15s', target: 30 },
    { duration: '15s', target: 50 },
    { duration: '15s', target: 100 },
    { duration: '20s', target: 150 },
    { duration: '20s', target: 200 },
    { duration: '1m',  target: 300 },
    { duration: '5s',  target: 0 },
  ],
};

export function setup() {
  return setupAdmin();
}
export default function (data) {
  escenarioCompleto(data);
}