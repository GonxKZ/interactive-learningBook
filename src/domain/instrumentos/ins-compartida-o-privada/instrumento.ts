/**
 * Un archivo de cuatro páginas entre el disco, la caché y dos procesos, para ver cuándo trabaja el disco,
 * quién ve lo que escribe el otro y qué queda cuando se va la luz.
 */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { iniciar, loQueVe, pedir, proximo, seguir, serviria } from './archivo.ts';
import type { Configuracion, Estado, Hecho, Paso } from './archivo.ts';
import { PRIMER_NIVEL, TODAS, examinar } from './piezas.ts';
import { contar, describirPaso, describirTrozo } from './textos.ts';

export type Accion = Paso | { readonly tipo: 'seguir' };

export interface Suceso {
  readonly que: Hecho;
  readonly piezas: readonly string[];
}

type MesaDelArchivo = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaDelArchivo['escenarios'][number];

const alternativas = (estado: Estado): readonly Accion[] =>
  estado.enCurso !== null || proximo(estado) !== null
    ? [{ tipo: 'seguir' }]
    : estado.opciones.filter((paso) => serviria(estado, paso));

function describirLoSiguiente(estado: Estado): string {
  if (estado.enCurso !== null) return describirTrozo(estado, estado.enCurso);
  const siguiente = proximo(estado);
  return siguiente === null ? 'No queda nada por hacer' : describirPaso(siguiente.paso, estado);
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-compartida-o-privada',
  iniciar,
  reducir: (estado, accion) => {
    const { estado: despues, hecho } = accion.tipo === 'seguir' ? seguir(estado) : pedir(estado, accion);
    const piezas = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
    return { estado: despues, sucesos: [{ que: hecho, piezas }] };
  },
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) =>
    accion.tipo === 'seguir' ? describirLoSiguiente(estado) : describirPaso(accion, estado),
  narrar: ({ que, piezas }) => ({ texto: contar(que), ...(piezas.length === 0 ? {} : { piezas }) }),
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'una página limpia de la caché es igual que la del disco',
      seCumple: ({ cache, disco }) =>
        cache.every((pagina, numero) => pagina === null || pagina.sucia || pagina.valor === disco[numero]),
    },
    {
      nombre: 'ninguna tabla lleva a una página que no está en la caché',
      seCumple: ({ cache, procesos }) =>
        [procesos.a, procesos.b].every(({ tabla }) =>
          tabla.every((entrada, numero) => entrada?.lleva !== 'cache' || (cache[numero] ?? null) !== null),
        ),
    },
    {
      nombre: 'quien puede escribir en una página de la caché es porque el sistema ya la tiene por sucia',
      seCumple: ({ cache, procesos }) =>
        [procesos.a, procesos.b].every(({ tabla }) =>
          tabla.every(
            (entrada, numero) =>
              entrada?.lleva !== 'cache' || !entrada.escribe || cache[numero]?.sucia === true,
          ),
        ),
    },
  ],
};

const leer = (quien: 'a' | 'b', pagina: number): Paso => ({ tipo: 'leer', quien, pagina });
const escribir = (quien: 'a' | 'b', pagina: number, valor: string): Paso => ({
  tipo: 'escribir',
  quien,
  pagina,
  valor,
});
const SEGUIR: Accion = { tipo: 'seguir' };

const segundaLectura: Escena = {
  id: 'segunda-lectura',
  titulo: 'Un programa detrás de otro',
  invitacion:
    'A lee dos páginas del archivo y termina. Después llega B, que lo lee entero. Mira en qué momentos trabaja el disco.',
  configuracion: {
    a: 'read',
    b: 'read',
    guion: [
      leer('a', 0),
      leer('a', 1),
      { tipo: 'terminar', quien: 'a' },
      ...[0, 1, 2, 3].map((pagina) => leer('b', pagina)),
    ],
    opciones: [],
  },
  horizonte: 11,
  fotogramas: [0, 4, 5, 7, 11],
  prediccion: {
    pregunta: '¿Cuántas de las seis páginas que piden entre los dos salen del disco?',
    opciones: [
      'Dos, las que pide A, porque B ya se encuentra el archivo leído',
      'Cuatro',
      'Seis, porque la memoria de A desaparece cuando termina',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      if (estado.cuentas.lecturas <= 2) return 0;
      return estado.cuentas.lecturas === 4 ? 1 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Salen ${estado.cuentas.lecturas}, una vez cada página. Lo que desaparece con A es su copia. Las páginas que había traído siguen en la caché, y B solo espera al disco en las que A no había pedido.`,
  },
};

const dosProcesos: Escena = {
  id: 'dos-procesos',
  titulo: 'Quién ve lo que escribe el otro',
  invitacion:
    'A tiene una proyección compartida y B, una privada. B lee la página 1 y escribe en la 0. Después escribe A en las dos. Sigue adónde lleva cada entrada.',
  configuracion: {
    a: 'compartida',
    b: 'privada',
    guion: [
      leer('b', 1),
      escribir('b', 0, 'B'),
      escribir('a', 0, 'A'),
      escribir('a', 1, 'A'),
      leer('b', 0),
      leer('b', 1),
    ],
    opciones: [],
  },
  horizonte: 16,
  fotogramas: [0, 4, 8, 11, 14],
  prediccion: {
    pregunta: '¿En qué páginas ve B lo que ha escrito A?',
    opciones: ['En ninguna', 'Solo en la 0', 'Solo en la 1', 'En las dos'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) =>
      (loQueVe(estado, 'b', 0) === 'A' ? 1 : 0) + (loQueVe(estado, 'b', 1) === 'A' ? 2 : 0),
    explicacion: ([{ estado }]) =>
      `B lee \`${loQueVe(estado, 'b', 0) ?? ''}\` en la página 0 y \`${loQueVe(estado, 'b', 1) ?? ''}\` en la 1. Una proyección privada no es una foto del archivo. La copia se hace página a página, y solo de aquellas en las que B escribe. Las demás son las de la caché.`,
  },
};

const conFsync: Configuracion = {
  a: 'read',
  b: 'read',
  guion: [
    escribir('a', 0, 'A'),
    { tipo: 'guardar', quien: 'a' },
    escribir('a', 1, 'A'),
    { tipo: 'terminar', quien: 'a' },
    leer('b', 1),
    { tipo: 'apagon' },
  ],
  opciones: [],
};

const apagon: Escena = {
  id: 'apagon',
  titulo: 'Se va la luz',
  invitacion:
    'A escribe en la página 0, llama a `fsync`, escribe en la 1 y termina. B alcanza a leer la 1 antes de que se vaya la luz. En la otra máquina, A no llama a `fsync`.',
  configuracion: conFsync,
  comparar: {
    rotulos: ['Con `fsync`', 'Sin `fsync`'],
    configuracion: { ...conFsync, guion: conFsync.guion.filter(({ tipo }) => tipo !== 'guardar') },
  },
  horizonte: 8,
  fotogramas: [0, 2, 3, 7, 8],
  prediccion: {
    pregunta:
      '¿Qué escrituras siguen en el archivo cuando vuelve la luz, en la máquina en la que A llama a `fsync`?',
    opciones: [
      'Ninguna',
      'Solo la de la página 0',
      'Solo la de la página 1',
      'Las dos, porque B ya había leído la segunda',
    ],
    segun: 'las-dos-historias',
    correcta: ([con]) => (con.estado.disco[0] === 'A' ? 1 : 0) + (con.estado.disco[1] === 'A' ? 2 : 0),
    explicacion: ([con, sin]) =>
      `En el disco queda \`${con.estado.disco.join('')}\`, y sin \`fsync\`, \`${sin.estado.disco.join('')}\`. B leyó la segunda escritura en la caché, así que parecía guardada. Que otro programa vea un dato no quiere decir que haya llegado al disco.`,
  },
};

const tresValores: Escena = {
  id: 'tres-valores',
  titulo: 'Un byte que vale tres cosas',
  invitacion:
    'Los dos han leído la página 0. Elige tú quién escribe y cuándo. Consigue que A, B y el disco tengan tres letras distintas a la vez.',
  configuracion: {
    a: 'compartida',
    b: 'privada',
    guion: [],
    // Con dos letras para A siempre se puede salir de un `msync`. Quien solo pulsa «siguiente» no ve la solución.
    opciones: [
      escribir('a', 0, 'A'),
      escribir('a', 0, 'C'),
      escribir('b', 0, 'B'),
      { tipo: 'guardar', quien: 'a' },
    ],
  },
  preparacion: [leer('a', 0), SEGUIR, SEGUIR, SEGUIR, leer('b', 0), SEGUIR, SEGUIR],
  horizonte: 16,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-compartida-o-privada',
  titulo: 'Un archivo entre el disco y dos procesos',
  resumen:
    'Un archivo de cuatro páginas, la caché del sistema y dos procesos que lo leen y lo escriben, con llamadas o con una proyección. Se puede ver qué hay en cada sitio y quitar la luz en cualquier momento.',
  representa: [
    'Cada página del archivo está una sola vez en la caché, y la usan todos los procesos que llegan a ella.',
    'Una proyección empieza sin permiso de escritura. La primera escritura provoca un fallo que ensucia la página, si es compartida, o la copia, si es privada.',
    'Escribir una página en el disco le quita a las tablas el permiso de escribir en ella, y la escritura siguiente vuelve a provocar un fallo.',
    'La muerte de un proceso no toca la caché, y un corte de luz se la lleva entera.',
  ],
  omite: [
    'El sistema solo escribe las páginas sucias cuando se lo piden. Linux también lo hace por su cuenta al cabo de unos segundos.',
    'El disco trae las páginas de una en una. Linux adelanta las siguientes cuando ve que se lee en orden, y cada fallo proyecta también las vecinas que ya están.',
    'Nadie echa páginas de la caché. En una máquina con poca memoria se irían las que llevan tiempo sin usarse.',
    'Las operaciones van una detrás de otra. Dos procesos de verdad se cruzan, y uno puede encontrarse a medias lo que escribe el otro.',
    'Que una proyección privada vea lo que otros escriben en el archivo es lo que hace Linux. La norma no lo promete.',
    'De cada página se sigue una letra. En una de verdad, un byte escrito ensucia o copia los 4096.',
    'Un `fsync` que vuelve deja aquí los datos a salvo. Se han encontrado discos que contestan que ya lo han guardado cuando todavía no.',
    'Con varias páginas sucias, `fsync` las lleva en orden, de la 0 a la 3. En una máquina de verdad ese orden no lo elige el programa, y un corte a la mitad puede dejar guardada la última y no la primera.',
  ],
  fuentes: [
    { recurso: '03-especificacion-2025-man-man2_mmap', lugar: 'MAP_SHARED y MAP_PRIVATE' },
    { recurso: '03-especificacion-2025-kdoc-mm_page_cache', lugar: 'Page Cache' },
    { recurso: '03-guia_curso-2009-duarte-pagecache', lugar: 'A Tale of Two Processes' },
    { recurso: '03-libro-2023-ostep-39-file-intro', lugar: '§39.7' },
    { recurso: '03-libro-2023-ostep-42-file-journaling', lugar: '§42.3, p. 9' },
  ],
};

export const mesaDelArchivo: MesaDelArchivo = {
  ficha,
  motor,
  escenarios: [segundaLectura, dosProcesos, apagon, tresValores],
};

export default registrar(mesaDelArchivo);
