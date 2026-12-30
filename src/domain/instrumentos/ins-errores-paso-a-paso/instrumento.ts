/**
 * Un programa pequeño ejecutado línea a línea, con las dos cuentas a la vista: lo que dicen de cada
 * instrucción las reglas de C y lo que sabe glibc.
 */
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type {
  Escenario,
  Mesa,
  Motor,
  PiezaViva,
  Prediccion,
  Transicion,
} from '../../laboratorios/nucleo/motor.ts';
import { citarCodigo } from '../../texto/marcado.ts';
import { ENTORNO, ESCENAS } from './escenas.ts';
import type { Escena } from './escenas.ts';
import { balance, comparten, ejecutar } from './maquina.ts';
import type { Estado } from './maquina.ts';
import { piezasDe } from './piezas.ts';
import { porQueNoVale, textoDe } from './programa.ts';
import type { Instruccion, Programa } from './programa.ts';
import { relatar } from './relato.ts';

export interface Configuracion {
  readonly programa: Programa;
}

/** Con el programa y cuántas líneas van se sabe todo lo demás, porque ejecutarlo da siempre lo mismo. */
export interface Situacion {
  readonly programa: Programa;
  readonly hechas: number;
}

export type Accion =
  /** Ejecutar una línea. Solo procede si es la siguiente. */
  | { readonly linea: number }
  /** Cambiar el programa por otro y volver al principio. Solo procede si compila. */
  | { readonly programa: Programa };

export type Suceso =
  | { readonly cuenta: 'c' | 'glibc'; readonly texto: string; readonly piezas: readonly string[] }
  | { readonly cuenta: 'ninguna'; readonly texto: string };

/* Ejecutar entero un programa cuesta poco, pero se pregunta muchas veces por el mismo. */

interface Ejecucion {
  readonly estados: readonly Estado[];
  readonly piezas: ReadonlyMap<string, PiezaViva>[];
}

const EJECUCIONES = new WeakMap<Programa, Ejecucion>();

function ejecucionDe(programa: Programa): Ejecucion {
  const hecha = EJECUCIONES.get(programa);
  if (hecha !== undefined) return hecha;
  const estados = ejecutar(programa, ENTORNO);
  const ejecucion = { estados, piezas: estados.map((_, paso) => piezasDe(programa, estados, paso)) };
  EJECUCIONES.set(programa, ejecucion);
  return ejecucion;
}

/** Cómo están las dos cuentas; `undefined` si nunca se llega tan lejos. */
export const estadoDe = ({ programa, hechas }: Situacion): Estado | undefined =>
  ejecucionDe(programa).estados[hechas];

const piezasEn = (programa: Programa, hechas: number): ReadonlyMap<string, PiezaViva> =>
  ejecucionDe(programa).piezas[hechas] ?? new Map<string, PiezaViva>();

/** Lo que ha pasado hasta aquí, sin mirar lo que viene después. */
const hastaAhora = ({ programa, hechas }: Situacion): readonly Estado[] =>
  ejecucionDe(programa).estados.slice(0, hechas + 1);

/* Un paso. */

function siguienteLinea({ programa, hechas }: Situacion): number | null {
  const { estados } = ejecucionDe(programa);
  return hechas + 1 < estados.length ? hechas + 1 : null;
}

const cambiadas = (programa: Programa, linea: number): readonly string[] => {
  const antes = piezasEn(programa, linea - 1);
  const ahora = piezasEn(programa, linea);
  return [...new Set([...antes.keys(), ...ahora.keys()])].filter((id) =>
    haCambiado(antes.get(id) ?? null, ahora.get(id) ?? null),
  );
};

const esDeC = (id: string): boolean => /^(?:programa|punteros?|objetos?)\b/u.test(id);

/** `malloc` y `free` los hace glibc. El resto lo hace el programa por su cuenta, también en el montón. */
const loHaceGlibc = ({ clase }: Instruccion): boolean => clase === 'pedir' || clase === 'liberar';

function ejecutarLinea(situacion: Situacion, linea: number): Transicion<Situacion, Suceso> {
  const { programa } = situacion;
  const estado = estadoDe({ programa, hechas: linea });
  const instruccion = programa[linea - 1];
  if (estado === undefined || instruccion === undefined || linea !== siguienteLinea(situacion)) {
    return { estado: situacion, sucesos: [{ cuenta: 'ninguna', texto: porQueNo(situacion, linea) }] };
  }
  const { segunC, segunGlibc } = relatar(hastaAhora(situacion), estado, instruccion);
  const piezas = cambiadas(programa, linea);
  const deGlibc = loHaceGlibc(instruccion) ? piezas.filter((id) => !esDeC(id)) : [];
  return {
    estado: { programa, hechas: linea },
    sucesos: [
      { cuenta: 'c', texto: segunC, piezas: piezas.filter((id) => !deGlibc.includes(id)) },
      { cuenta: 'glibc', texto: segunGlibc, piezas: deGlibc },
    ],
  };
}

function cambiarPrograma(situacion: Situacion, programa: Programa): Transicion<Situacion, Suceso> {
  const defecto = porQueNoVale(programa);
  return defecto === null
    ? {
        estado: { programa, hechas: 0 },
        sucesos: [{ cuenta: 'ninguna', texto: 'El programa es otro, y el montón vuelve a estar vacío.' }],
      }
    : { estado: situacion, sucesos: [{ cuenta: 'ninguna', texto: defecto }] };
}

function porQueNo(situacion: Situacion, linea: number): string {
  const toca = siguienteLinea(situacion);
  if (toca !== null) return `Ahora toca la línea ${String(toca)}, y no la ${String(linea)}.`;
  return situacion.hechas < situacion.programa.length
    ? `El programa se paró en la línea ${String(situacion.hechas)} y ya no ejecuta ninguna más.`
    : 'El programa ya ha terminado.';
}

const contarLineas = ({ length }: Programa): string =>
  length === 1 ? '1 línea' : `${String(length)} líneas`;

export const motor: Motor<Configuracion, Situacion, Accion, Suceso> = {
  id: 'ins-errores-paso-a-paso',
  iniciar: ({ programa }) => ({ programa, hechas: 0 }),
  reducir: (situacion, accion) =>
    'programa' in accion
      ? cambiarPrograma(situacion, accion.programa)
      : ejecutarLinea(situacion, accion.linea),
  siguiente: (situacion) => {
    const linea = siguienteLinea(situacion);
    return linea === null ? null : { linea };
  },
  describir: (accion, { programa }) => {
    if ('programa' in accion) return `Cambia el programa por otro de ${contarLineas(accion.programa)}`;
    const { linea } = accion;
    const codigo = textoDe(programa)[linea - 1];
    return codigo === undefined
      ? `Ejecuta la línea ${String(linea)}, que no existe`
      : `Ejecuta la línea ${String(linea)}, ${citarCodigo(codigo)}`;
  },
  narrar: (suceso) => {
    if (suceso.cuenta === 'ninguna') return { texto: suceso.texto };
    const { cuenta, texto, piezas } = suceso;
    return cuenta === 'c'
      ? { texto: `Según C: ${texto}`, categoria: 'norma', piezas }
      : { texto: `Según glibc: ${texto}`, categoria: 'implementacion', piezas };
  },
  piezas: ({ programa, hechas }) =>
    [...piezasEn(programa, hechas).values()].filter(({ padre }) => padre === null).map(({ id }) => id),
  examinar: ({ programa, hechas }, id) => piezasEn(programa, hechas).get(id) ?? null,
  invariantes: [
    {
      nombre: 'cuando el programa se para no se ejecuta ninguna línea más',
      seCumple: (situacion) => estadoDe(situacion) !== undefined,
    },
    {
      nombre: 'mientras se cumplen las reglas de C, ningún byte tiene dos dueños',
      seCumple: (situacion) =>
        hastaAhora(situacion).every(
          (estado, paso, todos) =>
            balance(todos.slice(0, paso + 1)).falta !== null || comparten(estado).length === 0,
        ),
    },
    {
      nombre: 'glibc solo para programas que ya han cometido un error',
      seCumple: (situacion) => {
        const { falta, sintoma } = balance(hastaAhora(situacion));
        return sintoma === null || (falta !== null && falta <= sintoma);
      },
    },
  ],
};

/* Las escenas. */

const dondeSePara: Prediccion<Situacion> = {
  pregunta: '¿En qué línea para glibc el programa?',
  opciones: [
    'En la 3, `strcpy(apodo, …)`',
    'En la 5, `free(lema)`',
    'En la 6, `free(apodo)`',
    'En ninguna. El programa termina',
  ],
  segun: 'esta-historia',
  correcta: ([{ estado }]) => {
    const { sintoma } = balance(hastaAhora(estado));
    return sintoma === null ? 3 : [3, 5, 6].indexOf(sintoma);
  },
  explicacion: ([{ estado }]) => {
    const { falta, sintoma } = balance(hastaAhora(estado));
    if (falta === null) return 'El apodo cabe, y no hay ningún error del que enterarse.';
    const culpa = `El error está en la línea ${String(falta)}, que pisa la cabecera de \`lema\`. Copiar letras no pasa por el asignador, así que glibc no se entera hasta que lee esa cabecera`;
    return sintoma === null
      ? `${culpa}. Esta vez no se entera nunca. La lee en la línea 5, y el tamaño que encuentra le vale.`
      : `${culpa}, en la ${String(sintoma)}.`;
  },
};

function escenarioDe(escena: Escena): Escenario<Configuracion, Situacion, Accion> {
  const { id, titulo, invitacion, programa, fotogramas, contra } = escena;
  return {
    id,
    titulo,
    invitacion,
    configuracion: { programa },
    horizonte: programa.length,
    fotogramas,
    ...(id === 'el-apodo' ? { prediccion: dondeSePara } : {}),
    ...(contra === undefined
      ? {}
      : { comparar: { rotulos: contra.rotulos, configuracion: { programa: contra.programa } } }),
  };
}

const [primera, ...resto] = ESCENAS;

export const mesaDeErrores: Mesa<Configuracion, Situacion, Accion, Suceso> = {
  ficha: {
    id: 'ins-errores-paso-a-paso',
    titulo: 'Errores de memoria, paso a paso',
    resumen:
      'Ejecuta un programa línea a línea y enseña a la vez lo que dicen las reglas de C y lo que sabe glibc, que son cosas distintas.',
    representa: [
      'Los bytes de cada bloque, los ocho de su cabecera y quién escribió cada uno por última vez.',
      'Las listas de bloques libres de glibc 2.43, con el enlace mezclado que guarda dentro de cada bloque.',
      'Las comprobaciones que hacen `malloc` y `free` en este recorrido, con el mensaje exacto con el que abortan.',
      'Los objetos según C, cada uno con los bytes que se pidieron y el tiempo que vive.',
    ],
    omite: [
      'Los bloques de más de 1040 bytes al liberarse, que glibc fusiona con sus vecinos. Si un programa llega ahí, la simulación lo dice y se para.',
      'Los bloques que glibc pide aparte con `mmap`, y ampliar el montón cuando se acaba.',
      'El búfer de `stdout`. La primera vez que un programa corriente llama a `puts`, la biblioteca pide a `malloc` 1024 bytes si escribe en un terminal y 4096 si escribe en una tubería. Aquí todos los programas llevan delante `setvbuf(stdout, nullptr, _IONBF, 0)`, que lo quita.',
      'Los demás hilos. Con varios, cada uno tiene sus listas y hay más de una arena.',
      'Lo que haría un compilador con un programa que tiene errores. Aquí cada línea hace lo que pone.',
    ],
    fuentes: [
      { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.24.3 y §6.2.4, párr. 2' },
      { recurso: '04-paper-2013-szekeres-sok-2013', lugar: 'pág. 2' },
    ],
  },
  motor,
  escenarios: [escenarioDe(primera), ...resto.map(escenarioDe)],
};

export default registrar(mesaDeErrores);
