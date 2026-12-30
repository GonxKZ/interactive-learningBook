/** El motor hace los mismos accesos que el programa en C++, en el mismo orden y a los mismos bytes. */
import { probarContraste } from '../comun/probar-contraste.ts';
import { SEMILLA, generarCasos } from './casos.ts';
import { observarMotor } from './observar.ts';

probarContraste({
  nombre: 'los árboles y el array ordenado',
  archivo: new URL('resultados.json', import.meta.url),
  semilla: SEMILLA,
  generarCasos,
  observarMotor,
});
