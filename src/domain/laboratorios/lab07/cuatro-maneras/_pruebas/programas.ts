/** Maneras cortas de escribir programas en las pruebas, y de ejecutarlos. */
import { motorDeCuatroManeras as motor } from '../motor.ts';
import type {
  Accion,
  CampoDeClase,
  Configuracion,
  Ejecucion,
  Estado,
  Hecho,
  Instruccion,
  Lenguaje,
  Lugar,
  Paso,
} from '../tipos.ts';

export const COMPARTIDOS: readonly CampoDeClase[] = [
  { nombre: 'izq', vinculo: 'compartido' },
  { nombre: 'der', vinculo: 'debil' },
];
export const UNICOS: readonly CampoDeClase[] = [
  { nombre: 'izq', vinculo: 'unico' },
  { nombre: 'der', vinculo: 'unico' },
];

const lugar = (escrito: string): Lugar => {
  const [variable = '', campo] = escrito.split('.');
  return campo === undefined ? { variable } : { variable, campo };
};

const PASOS: Readonly<Record<string, Paso>> = {
  '<-': 'mover',
  '=': 'compartir',
  '~': 'observar',
  '&': 'prestar',
};

/**
 * Lee un programa escrito en una línea: `a* a.izq=b { r&a } !r -a gc free:a`.
 *
 * `a*` crea un objeto con dueño compartido y `a^` con dueño único; `x<-y` mueve, `x=y` comparte, `x~y`
 * observa y `x&y` toma prestado; `!x` usa, `-x` suelta y `free:x` libera a mano. `p*b` crea en `p` el objeto `b`.
 */
export function leer(escrito: string): readonly Instruccion[] {
  return escrito.split(/\s+/u).map((trozo): Instruccion => {
    if (trozo === '{') return { tipo: 'abrir' };
    if (trozo === '}') return { tipo: 'cerrar' };
    if (trozo === 'gc') return { tipo: 'recolectar' };
    if (trozo.startsWith('free:')) return { tipo: 'liberar', lugar: lugar(trozo.slice('free:'.length)) };
    if (trozo.startsWith('!')) return { tipo: 'usar', lugar: lugar(trozo.slice(1)) };
    if (trozo.startsWith('-')) return { tipo: 'soltar', lugar: lugar(trozo.slice(1)) };
    const [, hacia = '', signo = '', de = ''] = /^([a-z0-9.]+)(<-|[=~&*^])([a-z0-9]*)$/u.exec(trozo) ?? [];
    const paso = PASOS[signo];
    if (paso !== undefined) return { tipo: 'asignar', hacia: lugar(hacia), de, paso };
    if (signo !== '*' && signo !== '^') throw new Error(`No sé leer «${trozo}»`);
    const vinculo = signo === '*' ? 'compartido' : 'unico';
    return { tipo: 'crear', variable: hacia, objeto: de === '' ? hacia : de, vinculo };
  });
}

export const configurar = (
  lenguajes: Configuracion['lenguajes'],
  programa: string | readonly Instruccion[],
  resto: Partial<Configuracion> = {},
): Configuracion => ({
  lenguajes,
  clase: COMPARTIDOS,
  programa: typeof programa === 'string' ? leer(programa) : programa,
  ...resto,
});

const ENTERA: Accion = { tipo: 'instruccion-entera' };

/** Ejecuta tantas líneas enteras como se digan, o el programa hasta el final. */
export function ejecutar(configuracion: Configuracion, lineas = Infinity): Estado {
  let estado = motor.iniciar(configuracion);
  for (let linea = 0; linea < lineas && !estado.terminado; linea += 1) {
    ({ estado } = motor.reducir(estado, ENTERA));
  }
  return estado;
}

export function de({ ejecuciones }: Estado, lenguaje: Lenguaje): Ejecucion {
  const suya = ejecuciones.find((una) => una.lenguaje === lenguaje);
  if (suya === undefined) throw new Error(`No se está mirando ${lenguaje}`);
  return suya;
}

export const enMemoria = (estado: Estado, lenguaje: Lenguaje): readonly string[] =>
  de(estado, lenguaje)
    .objetos.filter(({ ocupa }) => ocupa)
    .map(({ id }) => id);

/** Lo que hace un lenguaje en todo el programa, resumido: «~a» se destruye, «-a» se libera, «=a» se lee. */
export function traza(configuracion: Configuracion, lenguaje: Lenguaje): string {
  let estado = motor.iniciar({ ...configuracion, lenguajes: [lenguaje] });
  const trozos: string[] = [];
  const escribir = (hecho: Hecho): string => {
    if (hecho.tipo === 'destruye') return `~${hecho.objeto}`;
    if (hecho.tipo === 'libera') return `-${hecho.objeto}`;
    if (hecho.tipo === 'retiene') return `…${hecho.objeto}`;
    if (hecho.tipo === 'libera-el-bloque') return `*${hecho.objeto}`;
    if (hecho.tipo === 'lee') return `=${hecho.objeto}`;
    if (hecho.tipo === 'lee-nada') return '=nada';
    if (hecho.tipo === 'recolecta') return `gc(${hecho.liberados.join('')})`;
    if (hecho.tipo === 'se-pierden') return `?${hecho.objetos.join('')}`;
    if (hecho.tipo === 'falla') return `!${hecho.fallo.tipo}`;
    return '';
  };
  while (!estado.terminado) {
    const paso = motor.reducir(estado, ENTERA);
    ({ estado } = paso);
    trozos.push(
      ...paso.sucesos.flatMap((suceso) => (suceso.tipo === 'hecho' ? [escribir(suceso.hecho)] : [])),
    );
  }
  return trozos.filter((trozo) => trozo !== '').join(' ');
}
