/**
 * Una línea del intérprete, desmontada en procesos: quién nace, qué cierra, qué copia y en qué orden
 * puede acabar cada cual.
 */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';
import {
  avanzar,
  escribirLlamada,
  extremosAbiertos,
  iniciar,
  llamadaPendiente,
  matar,
  puedenAvanzar,
} from './maquina.ts';
import type { Configuracion, Estado, Paso, Suceso } from './maquina.ts';
import { narrarSuceso } from './narracion.ts';
import { examinar, piezasDePrimerNivel, todasLasPiezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'avanza' | 'mata';
  readonly pid: number;
}

/** Lo que ha pasado y las piezas que han quedado distintas. */
export interface SucesoConPiezas {
  readonly que: Suceso;
  readonly piezas: readonly string[];
}

type MesaDelArbol = Mesa<Configuracion, Estado, Accion, SucesoConPiezas>;
type Escena = MesaDelArbol['escenarios'][number];

function piezasCambiadas(antes: Estado, ahora: Estado): readonly string[] {
  return [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );
}

const dar = (estado: Estado, { tipo, pid }: Accion): Paso =>
  tipo === 'mata' ? matar(estado, pid) : avanzar(estado, pid);

const alternativas = (estado: Estado): readonly Accion[] =>
  puedenAvanzar(estado).map((pid) => ({ tipo: 'avanza', pid }));

function describir({ tipo, pid }: Accion, estado: Estado): string {
  const proceso = estado.procesos.find((candidato) => candidato.pid === pid);
  if (proceso === undefined) return `El proceso ${pid}, que no existe`;
  if (tipo === 'mata') return `Matar el ${pid} (${proceso.nombre}) con \`SIGKILL\``;
  const llamada = llamadaPendiente(proceso);
  return llamada === null
    ? `El ${pid} (${proceso.nombre}) no tiene nada que hacer`
    : `El ${pid} (${proceso.nombre}) llama a ${citarCodigo(escribirLlamada(llamada))}`;
}

const motor: Motor<Configuracion, Estado, Accion, SucesoConPiezas> = {
  id: 'ins-arbol-de-procesos',
  iniciar,
  reducir: (estado, accion) => {
    const { estado: despues, suceso } = dar(estado, accion);
    return { estado: despues, sucesos: [{ que: suceso, piezas: piezasCambiadas(estado, despues) }] };
  },
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir,
  narrar: ({ que, piezas }) => ({
    texto: narrarSuceso(que),
    ...(piezas.length === 0 ? {} : { piezas }),
  }),
  piezas: piezasDePrimerNivel,
  examinar,
  invariantes: [
    {
      nombre: 'cada descriptor lleva a algo que sigue abierto',
      seCumple: ({ procesos, abiertos }) =>
        procesos.every(({ descriptores }) =>
          descriptores.every(({ abierto }) => abiertos.some(({ id }) => id === abierto)),
        ),
    },
    {
      nombre: 'en una tubería nunca hay más de lo que cabe',
      seCumple: ({ tuberias, capacidad }) => tuberias.every(({ lineas }) => lineas.length <= capacidad),
    },
    {
      nombre: 'una tubería existe mientras alguien tenga abierto uno de sus extremos',
      seCumple: (estado) =>
        estado.tuberias.every(
          ({ id }) => extremosAbiertos(estado, id, 'lectura') + extremosAbiertos(estado, id, 'escritura') > 0,
        ),
    },
    {
      nombre: 'cuando ya nadie puede seguir, bash ha recogido a todos sus hijos',
      seCumple: (estado) => puedenAvanzar(estado).length > 0 || estado.procesos.length === 1,
      exigible: ({ olvidaCerrar }) => !olvidaCerrar,
    },
  ],
};

const lineasDe = (estado: Estado, archivo: string): readonly string[] =>
  estado.archivos.find(({ nombre }) => nombre === archivo)?.lineas ?? [];

const CARPETA = [
  { nombre: 'carta.txt', lineas: ['hola'] },
  { nombre: 'notas.txt', lineas: ['pan', 'leche'] },
];

const unaOrden: Escena = {
  id: 'una-orden',
  titulo: 'Una orden de principio a fin',
  invitacion:
    'Avanza paso a paso y sigue al proceso 101. Fíjate en qué momento deja de ser bash y en qué queda de él cuando termina.',
  configuracion: { orden: 'ls', archivos: CARPETA, olvidaCerrar: false, capacidad: 4 },
  horizonte: 10,
  fotogramas: [0, 1, 2, 5, 6],
};

const redirigir: Escena = {
  id: 'redirigir',
  titulo: 'La salida, a un archivo',
  invitacion:
    'En la carpeta hay dos archivos, `carta.txt` y `notas.txt`. Mira quién abre `lista.txt` y qué programa está ejecutando en ese momento.',
  configuracion: { orden: 'ls > lista.txt', archivos: CARPETA, olvidaCerrar: false, capacidad: 4 },
  horizonte: 12,
  fotogramas: [0, 2, 3, 5, 9],
  prediccion: {
    pregunta: '¿Qué nombres habrá en `lista.txt` cuando acabe la orden?',
    opciones: [
      '`carta.txt` y `notas.txt`',
      '`carta.txt`, `lista.txt` y `notas.txt`',
      'Ninguno, porque `ls` escribe en la terminal',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const lineas = lineasDe(estado, 'lista.txt');
      if (lineas.length === 0) return 2;
      return lineas.includes('lista.txt') ? 1 : 0;
    },
    explicacion: ([{ estado }]) =>
      `El archivo lo crea el hijo de bash antes de convertirse en \`ls\`. Cuando \`ls\` mira la carpeta, \`lista.txt\` ya está ahí, vacío, y sale en la lista como los demás: ${lineasDe(estado, 'lista.txt').length} nombres.`,
  },
};

const entubar: Escena = {
  id: 'entubar',
  titulo: 'De la salida de uno a la entrada de otro',
  invitacion:
    'Elige tú quién avanza. Prueba a adelantar a `wc` todo lo que puedas y mira dónde se queda parado y qué lo despierta.',
  configuracion: { orden: 'ls | wc -l', archivos: CARPETA, olvidaCerrar: false, capacidad: 4 },
  horizonte: 30,
  fotogramas: [0, 1, 5, 9, 12, 18],
};

const sinCerrar: Escena = {
  id: 'sin-cerrar',
  titulo: 'Un descriptor sin cerrar',
  invitacion:
    'Es la misma orden dos veces. En la segunda, bash se olvida de cerrar su copia del extremo por el que se escribe. Compara cómo acaba cada una.',
  configuracion: { orden: 'ls | wc -l', archivos: CARPETA, olvidaCerrar: false, capacidad: 4 },
  comparar: {
    rotulos: ['Bash cierra', 'Bash se olvida'],
    configuracion: { orden: 'ls | wc -l', archivos: CARPETA, olvidaCerrar: true, capacidad: 4 },
  },
  horizonte: 30,
  fotogramas: [0, 3, 12, 18],
  prediccion: {
    pregunta: '¿Qué le pasa a la segunda si bash no cierra esa copia?',
    opciones: [
      'Nada, `wc` cuenta lo mismo',
      '`wc` cuenta una línea de más',
      '`wc` no acaba nunca y el indicador no vuelve',
    ],
    segun: 'las-dos-historias',
    correcta: ([bien, olvido]) => {
      if (olvido.estado.procesos.length > 1) return 2;
      return olvido.estado.terminal.join() === bien.estado.terminal.join() ? 0 : 1;
    },
    explicacion: ([bien, olvido]) =>
      `Cuando bash cierra, \`wc\` escribe ${bien.estado.terminal.join(' ')} y todo termina. Cuando se olvida, \`ls\` acaba igual, pero queda un extremo de escritura abierto y \`wc\` sigue esperando por si llega algo más. Al final hay ${olvido.estado.procesos.length} procesos parados, bash y \`wc\`, cada uno esperando al otro.`,
  },
};

const quienLlegaAntes: Escena = {
  id: 'quien-llega-antes',
  titulo: 'Dos hijos que corren a la vez',
  invitacion:
    'La carpeta está vacía. Los dos hijos avanzan a la vez y tú decides quién da cada paso. Intenta que salga un número y después el otro.',
  configuracion: { orden: 'ls | wc -l > cuenta.txt', archivos: [], olvidaCerrar: false, capacidad: 4 },
  horizonte: 40,
  fotogramas: [0, 5, 10, 22],
  prediccion: {
    pregunta: '¿Qué número puede acabar en `cuenta.txt`?',
    opciones: ['Siempre 0', 'Siempre 1', 'Unas veces 0 y otras 1'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const numeros = new Set(finales.map(({ estado }) => lineasDe(estado, 'cuenta.txt').join()));
      if (numeros.size > 1) return 2;
      return numeros.has('1') ? 1 : 0;
    },
    explicacion: (finales) => {
      const numeros = [...new Set(finales.map(({ estado }) => lineasDe(estado, 'cuenta.txt').join()))].sort();
      return `Depende de si \`ls\` mira la carpeta antes o después de que el otro hijo cree \`cuenta.txt\`. Nadie ha fijado ese orden, así que pueden darse las dos cosas: ${numeros.join(' y ')}.`;
    },
  },
};

const nadieLee: Escena = {
  id: 'nadie-lee',
  titulo: 'Escribir cuando ya no lee nadie',
  invitacion:
    '`yes` escribe una `y` detrás de otra sin parar nunca, y `head -2` acaba en cuanto tiene dos. Mira qué le ocurre a `yes` después.',
  configuracion: { orden: 'yes | head -2', archivos: [], olvidaCerrar: false, capacidad: 4 },
  horizonte: 40,
  fotogramas: [0, 5, 12, 20],
  prediccion: {
    pregunta: '¿Cómo acaba `yes`, que no sabe parar?',
    opciones: [
      'No acaba, y hay que pulsar Ctrl+C',
      'Lo mata el núcleo cuando escribe en una tubería sin lectores',
      'Lo mata `head` antes de irse',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const yes = estado.recogidos.find(({ nombre }) => nombre === 'yes');
      if (yes === undefined) return 0;
      return yes.fin.clase === 'senal' && yes.fin.senal === 'SIGPIPE' ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `\`head\` no sabe quién le escribe. Termina, se cierra el último extremo de lectura y, en su siguiente \`write\`, \`yes\` recibe \`SIGPIPE\`. En la terminal quedan ${estado.terminal.length} líneas.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Escribe tu orden',
  invitacion:
    'Cambia la línea y los archivos de la carpeta. Entiende `|`, `<` y `>`, y sabe ejecutar `cat`, `echo`, `false`, `grep`, `head`, `ls`, `sort`, `true`, `uniq`, `wc` y `yes`.',
  configuracion: {
    orden: 'sort < frutas.txt | uniq > unicas.txt',
    archivos: [{ nombre: 'frutas.txt', lineas: ['pera', 'uva', 'pera', 'higo'] }],
    olvidaCerrar: false,
    capacidad: 4,
  },
  horizonte: 60,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-arbol-de-procesos',
  titulo: 'Una línea del intérprete, proceso a proceso',
  resumen:
    'Escribes una orden y ves las llamadas con las que bash la convierte en procesos: quién nace, qué descriptores se copian y se cierran y en qué orden puede acabar cada uno.',
  representa: [
    'Las llamadas y los números de descriptor son los que hace bash 5.3 con la misma línea, comprobados con `strace` en Linux 7.0.',
    'Dos procesos listos pueden avanzar en cualquier orden, y se puede recorrer cualquiera de ellos.',
    'Una lectura de una tubería vacía espera mientras quede abierto un extremo de escritura, y una escritura sin lectores acaba con `SIGPIPE`.',
  ],
  omite: [
    'En la tubería caben cuatro líneas, no los 64 KiB de Linux, para que se llene a la vista.',
    'Los programas leen y escriben por líneas y sin la memoria intermedia de la biblioteca de C, que en la realidad junta muchas escrituras en una.',
    'Leer de la terminal da siempre el final de la entrada, como si pulsaras Ctrl+D nada más empezar.',
    'Bash hace antes y después otras llamadas (señales, grupos de procesos, la búsqueda del programa en la lista de carpetas) que aquí no salen.',
  ],
  fuentes: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§1.2 y §1.3' },
    { recurso: '03-paper-1974-ritchie-unix-1974', lugar: '§5 y §6' },
    { recurso: '03-especificacion-2025-man-man2_fork', lugar: '«DESCRIPTION»' },
  ],
};

export const mesaDelArbol: MesaDelArbol = {
  ficha,
  motor,
  escenarios: [unaOrden, redirigir, entubar, sinCerrar, quienLlegaAntes, nadieLee, libre],
};

export default registrar(mesaDelArbol);
