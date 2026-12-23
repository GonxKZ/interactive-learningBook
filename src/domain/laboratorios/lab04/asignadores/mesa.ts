import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenariosDeAsignadores } from './escenarios.ts';
import { motorDeAsignadores } from './motor.ts';
import type {
  AccionDeAsignadores,
  ConfiguracionDeAsignadores,
  EstadoDeAsignadores,
  SucesoDeAsignadores,
} from './motor.ts';
import {
  CITA_AJUSTES,
  CITA_ARENA,
  CITA_BUDDY,
  CITA_ETIQUETAS,
  CITA_MALLOPT,
  CITA_POOL,
  CITA_SLAB,
  CITA_TRIM,
} from './piezas.ts';

const ficha: FichaDeMesa = {
  id: 'lab04/asignadores',
  titulo: 'Cinco maneras de repartir la memoria',
  resumen:
    'Una arena, un pool, un slab, un sistema de parejas y unas listas de huecos atienden al mismo programa. Y, aparte, el `malloc` de glibc.',
  representa: [
    'Qué bytes entrega cada asignador, cuáles se pierden dentro de los bloques, cuáles fuera y cuál es la mayor petición que cabría.',
    'Las cabeceras, el corte de lo que sobra y la fusión con los vecinos de las listas de huecos, con cinco maneras de elegir el hueco.',
    'El `malloc` de glibc 2.43 en x86-64 con un hilo: la caché del hilo, las listas, la cima, `realloc`, `malloc_trim` y cuándo entrega memoria al sistema. En 20 000 programas al azar de 200 operaciones, la posición de cada bloque, el tamaño del montón y las páginas en memoria física salen iguales que en el de verdad.',
    'Dos tramos de peticiones grabados mientras arrancaba Python y mientras GCC compilaba un archivo.',
  ],
  omite: [
    'Los hilos. Con varios, glibc reparte las peticiones entre varios montones, y casi todos los asignadores modernos se diseñan alrededor de eso.',
    'El tiempo. La mesa cuenta huecos mirados y llamadas al sistema; lo que tarda cada operación depende de la caché y del procesador.',
    'Las páginas del slab, que aquí miden 512 o 1024 bytes para que se vean en pantalla. En el de Bonwick eran de 4096, y los objetos grandes llevaban sus cuentas aparte.',
  ],
  fuentes: [
    CITA_ETIQUETAS,
    CITA_BUDDY,
    CITA_SLAB,
    CITA_ARENA,
    CITA_POOL,
    CITA_AJUSTES,
    CITA_MALLOPT,
    CITA_TRIM,
  ],
};

export const mesaDeAsignadores: Mesa<
  ConfiguracionDeAsignadores,
  EstadoDeAsignadores,
  AccionDeAsignadores,
  SucesoDeAsignadores
> = { ficha, motor: motorDeAsignadores, escenarios: escenariosDeAsignadores };

export default registrar(mesaDeAsignadores);
