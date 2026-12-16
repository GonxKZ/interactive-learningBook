import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeCache } from './escenarios.ts';
import { motorDeCache } from './motor.ts';
import type {
  AccionDeMesaCache,
  ConfiguracionDeMesaCache,
  EstadoDeMesaCache,
  SucesoDeMesaCache,
} from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'lab02/cache',
  titulo: 'Jerarquía de cachés y partición de direcciones',
  resumen:
    'Muestra cómo se parte una dirección en etiqueta, índice y desplazamiento, cómo se llenan y expulsan las vías y por qué cambia la tasa de fallos según el recorrido.',
  representa: [
    'La geometría exacta por conjuntos, vías y líneas de uno o varios niveles, delegada en el motor compartido contrastado uno a uno con Valgrind Cachegrind.',
    'Las cuatro políticas de reemplazo (LRU, pseudo-LRU en árbol, FIFO y azar con semilla), la escritura diferida o inmediata y la inclusión entre niveles.',
    'La clasificación de cada fallo en primera vez, capacidad, conflicto e inclusión con la caché equivalente totalmente asociativa de Hill y Smith.',
  ],
  omite: [
    'Prebuscadores automáticos y paralelismo entre fallos en vuelo: en un núcleo real un recorrido seguido oculta parte de la latencia de memoria.',
    'La traducción virtual a física de la TLB y la contención de ancho de banda con otros núcleos: los ciclos del reloj son una suma ilustrativa de latencias fijas por nivel (4 ciclos en L1d y 14 en L2 según AMD Zen 4; 100 ciclos de memoria principal).',
  ],
  fuentes: [
    { recurso: 'hill-smith-1989-cache-associativity', lugar: 'pp. 1612-1630' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.6.2-2.6.4, pp. 17-19' },
    { recurso: 'drepper-2007-memory', lugar: '§3.2-3.3, pp. 18-24' },
    { recurso: 'ostrovsky-2010-gallery-cache-effects', lugar: 'ejemplos 1 y 5' },
  ],
};

export const mesaDeCache: Mesa<
  ConfiguracionDeMesaCache,
  EstadoDeMesaCache,
  AccionDeMesaCache,
  SucesoDeMesaCache
> = {
  ficha,
  motor: motorDeCache,
  escenarios: escenariosDeCache,
};

export default registrar(mesaDeCache);
