/**
 * Mesa de los bancos: cuántas pasadas necesita la memoria compartida para servir la carga de un warp,
 * según la palabra que pide cada carril.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { CARRILES, pasadasNecesarias } from '../comun/bancos.ts';
import { palabrasDe } from '../comun/patrones.ts';
import { motorDeBancos } from './motor.ts';
import type { AccionDeBancos, ConfiguracionDeBancos, EstadoDeBancos, SucesoDeBancos } from './motor.ts';

type EscenaDeBancos = Escenario<ConfiguracionDeBancos, EstadoDeBancos, AccionDeBancos>;

const SEMILLA = 12;

const con = (patron: ConfiguracionDeBancos['patron']): ConfiguracionDeBancos => ({
  patron,
  semilla: SEMILLA,
});

const pasadas = (final: Final<EstadoDeBancos> | undefined): number => final?.estado.servidas ?? 0;

const enPasadas = (cuantas: number): string => (cuantas === 1 ? '1 pasada' : `${cuantas} pasadas`);

/** Índice de la opción que dice cuál de las dos historias necesita más pasadas: la primera, la segunda o ninguna. */
const cualMas = (a: number, b: number): number => {
  if (a > b) return 0;
  return a < b ? 1 : 2;
};

/** Lo que piden los 32 carriles al leer entera la fila 7 de la matriz barajada, cada uno una columna. */
const FILA_BARAJADA = Array.from(
  { length: CARRILES },
  (_, columna) => palabrasDe({ tipo: 'columna-barajada', columna })[7] ?? null,
);

const cadaUnoASuPuerta: EscenaDeBancos = {
  id: 'cada-uno-a-su-puerta',
  titulo: 'Cada uno a su puerta',
  invitacion:
    'Cada carril pide la palabra que lleva su número. Antes de servir, mira a qué banco llama cada uno.',
  configuracion: con({ tipo: 'paso', paso: 1, inicio: 0 }),
  horizonte: 40,
  fotogramas: [0, 1],
  prediccion: {
    pregunta: '¿Cuántas pasadas necesita la memoria para dar su palabra a los 32 carriles?',
    opciones: ['Una', 'Dos', 'Treinta y dos, una por carril'],
    segun: 'esta-historia',
    correcta: ([final]) => Math.min(pasadas(final), 3) - 1,
    explicacion: ([final]) =>
      `Cada carril llama a un banco distinto, así que los 32 bancos trabajan a la vez y basta con ${enPasadas(pasadas(final))}. Quien responde 32 imagina una memoria que atiende a los carriles de uno en uno.`,
  },
};

const todosALaMisma: EscenaDeBancos = {
  id: 'todos-a-la-misma',
  titulo: 'Todos a la misma',
  invitacion:
    'Los 32 carriles piden la palabra 5. En la otra historia piden 32 palabras distintas que caen todas en el banco 5.',
  configuracion: con({ tipo: 'paso', paso: 0, inicio: 5 }),
  comparar: {
    rotulos: ['Todos a la misma palabra', 'Todos al mismo banco'],
    configuracion: con({ tipo: 'paso', paso: 32, inicio: 5 }),
  },
  horizonte: 40,
  fotogramas: [0, 1],
  prediccion: {
    pregunta: '¿Qué petición necesita más pasadas?',
    opciones: ['La de la misma palabra', 'La del mismo banco con palabras distintas', 'Las dos igual'],
    segun: 'las-dos-historias',
    correcta: ([misma, banco]) => cualMas(pasadas(misma), pasadas(banco)),
    explicacion: ([misma, banco]) =>
      `La palabra que piden todos se lee una vez y llega a los 32 carriles a la vez: ${enPasadas(pasadas(misma))}. Las 32 palabras distintas del banco 5 hacen cola y salen de una en una: ${enPasadas(pasadas(banco))}. Un banco solo se atasca cuando le piden palabras distintas.`,
  },
};

const unaColumnaDeMas: EscenaDeBancos = {
  id: 'una-columna-de-mas',
  titulo: 'Una columna de más',
  invitacion:
    'Cada carril lee su fila en la columna 0 de una matriz de 32×32 palabras, como al trasponerla. La otra historia añade una columna de relleno a cada fila.',
  configuracion: con({ tipo: 'columna', columna: 0, relleno: 0 }),
  comparar: {
    rotulos: ['Sin relleno', 'Con una columna de relleno'],
    configuracion: con({ tipo: 'columna', columna: 0, relleno: 1 }),
  },
  horizonte: 40,
  fotogramas: [0, 1, 32],
  prediccion: {
    pregunta: '¿Cuántas pasadas ahorra la columna de relleno?',
    opciones: ['Ninguna', 'La mitad', 'Todas menos una'],
    segun: 'las-dos-historias',
    correcta: ([sin, con1]) => {
      if (pasadas(con1) >= pasadas(sin)) return 0;
      return pasadas(con1) === 1 ? 2 : 1;
    },
    explicacion: ([sin, con1]) =>
      `Sin relleno, cada fila mide 32 palabras y todas empiezan en el banco 0, así que la columna entera cae en él: ${enPasadas(pasadas(sin))}. Con una palabra más por fila, cada fila empieza un banco más allá y la columna se reparte por los 32 bancos: ${enPasadas(pasadas(con1))}.`,
  },
};

const sinGastarMemoria: EscenaDeBancos = {
  id: 'sin-gastar-memoria',
  titulo: 'La misma cura sin gastar memoria',
  invitacion:
    'La matriz vuelve a medir 32×32, sin relleno, pero cada fila f guarda su columna c en el sitio c XOR f. Los carriles leen la columna 0.',
  configuracion: con({ tipo: 'columna-barajada', columna: 0 }),
  comparar: {
    rotulos: ['Filas barajadas', 'Filas sin barajar'],
    configuracion: con({ tipo: 'columna', columna: 0, relleno: 0 }),
  },
  horizonte: 40,
  fotogramas: [0, 1],
  prediccion: {
    pregunta: '¿Cuántas pasadas necesita ahora la columna 0?',
    opciones: ['Una', 'Dos', 'Treinta y dos, porque la matriz mide lo mismo que antes'],
    segun: 'las-dos-historias',
    correcta: ([barajada]) => Math.min(pasadas(barajada), 3) - 1,
    explicacion: ([barajada, corriente]) =>
      `El sitio 0 XOR f es distinto en cada fila, así que los 32 carriles caen en 32 bancos y basta con ${enPasadas(pasadas(barajada))}. Sin barajar son ${enPasadas(pasadas(corriente))}. Las filas no salen perdiendo: cada una sigue ocupando sus 32 palabras, en otro orden, y leerla entera cuesta ${enPasadas(pasadasNecesarias(FILA_BARAJADA))}. El precio es calcular un XOR en cada acceso.`,
  },
};

const elPasoQueLoEstropea: EscenaDeBancos = {
  id: 'el-paso-que-lo-estropea',
  titulo: 'El paso que lo estropea',
  invitacion: 'El carril k pide la palabra 2·k. En la otra historia pide la 3·k, más separadas todavía.',
  configuracion: con({ tipo: 'paso', paso: 2, inicio: 0 }),
  comparar: { rotulos: ['Paso 2', 'Paso 3'], configuracion: con({ tipo: 'paso', paso: 3, inicio: 0 }) },
  horizonte: 40,
  fotogramas: [0, 1, 2],
  prediccion: {
    pregunta: '¿Qué paso necesita más pasadas?',
    opciones: ['El paso 2', 'El paso 3', 'Los dos igual'],
    segun: 'las-dos-historias',
    correcta: ([dos, tres]) => cualMas(pasadas(dos), pasadas(tres)),
    explicacion: ([dos, tres]) =>
      `Con paso 2, los carriles k y k + 16 caen en el mismo banco y hacen falta ${enPasadas(pasadas(dos))}. Con paso 3 basta con ${enPasadas(pasadas(tres))}: 3 y 32 no tienen ningún divisor común, así que los 32 carriles caen en 32 bancos distintos. El número de pasadas lo decide el máximo común divisor del paso y 32.`,
  },
};

const bitsAlReves: EscenaDeBancos = {
  id: 'bits-al-reves',
  titulo: 'Los bits al revés',
  invitacion:
    'Una FFT de 1024 datos empieza reordenándolos: el carril k lee el dato cuyo índice es k con sus 10 bits al revés. Mira dónde caen los 32 carriles del primer warp.',
  configuracion: con({ tipo: 'bits-al-reves', bits: 10, relleno: 0 }),
  comparar: {
    rotulos: ['Sin relleno', 'Con una palabra libre cada 32'],
    configuracion: con({ tipo: 'bits-al-reves', bits: 10, relleno: 1 }),
  },
  horizonte: 40,
  fotogramas: [0, 1, 32],
  prediccion: {
    pregunta: '¿Cuántas pasadas necesita el primer warp?',
    opciones: ['Una', 'Dos', 'Treinta y dos'],
    segun: 'esta-historia',
    correcta: ([final]) => Math.min(pasadas(final), 3) - 1,
    explicacion: ([final]) =>
      `Al dar la vuelta a 10 bits, los índices 0 a 31 se convierten en múltiplos de 32, y todos caen en el banco 0: ${enPasadas(pasadas(final))}. Dejar una palabra libre cada 32 corre cada dato un banco y deshace la cola.`,
  },
};

const libre: EscenaDeBancos = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige un patrón, pinta la palabra de cualquier carril o sortea una petición, y cuenta las pasadas antes de servirla.',
  configuracion: con({ tipo: 'paso', paso: 1, inicio: 0 }),
  horizonte: 40,
  fotogramas: [0],
};

export const mesaDeBancos: Mesa<ConfiguracionDeBancos, EstadoDeBancos, AccionDeBancos, SucesoDeBancos> = {
  ficha: {
    id: 'lab12/bancos',
    titulo: 'Bancos de la memoria compartida',
    resumen:
      'Los 32 carriles de un warp piden a la vez palabras de la memoria compartida, que está repartida en 32 bancos y cada banco entrega una palabra por pasada.',
    representa: [
      'La palabra n de 4 bytes está en el banco n mod 32, y cada banco entrega una palabra por ciclo, como en las GPU de NVIDIA desde la capacidad de cómputo 5.0.',
      'Si varios carriles piden palabras distintas del mismo banco, la carga se parte en tantas pasadas como palabras distintas tiene el banco más pedido. Si piden la misma palabra, una sola lectura llega a todos.',
      'En la RTX 4070 de la máquina del libro, cada carga de un warp tarda tantos ciclos como pasadas dice el modelo, con un mínimo de 2: así salió en los 3269 patrones medidos.',
    ],
    omite: [
      'La RTX 4070 no atiende más de una carga de un warp cada 2 ciclos aunque no haya conflictos, así que allí una pasada y dos cuestan lo mismo.',
      'Solo hay cargas de 4 bytes. Con 8 y 16 bytes por carril, la RTX 4070 se comporta como si partiera el warp en mitades o en cuartos, y la carga sin conflictos tarda 2 y 4 ciclos.',
      'Las escrituras: si varios carriles escriben en la misma palabra, solo uno lo consigue, y la guía no dice cuál.',
      'El orden en que un banco atiende a sus palabras no está documentado: aquí va primero la del carril más bajo.',
      'Los carriles inactivos, los otros warps que piden a la vez y el tiempo que tarda en llegar el dato.',
    ],
    fuentes: [
      { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.4.2, p. 81-82' },
      { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: 'p. 87-88, la matriz traspuesta' },
      { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: 'p. 51' },
      { recurso: '17-2013-harris-shared-memory', lugar: '«Shared memory bank conflicts»' },
      { recurso: '17-2022-mao-shared-memory-banks', lugar: '«Memory Bank Conflicts»' },
    ],
  },
  motor: motorDeBancos,
  escenarios: [
    cadaUnoASuPuerta,
    todosALaMisma,
    unaColumnaDeMas,
    sinGastarMemoria,
    elPasoQueLoEstropea,
    bitsAlReves,
    libre,
  ],
};

export default registrar(mesaDeBancos);
