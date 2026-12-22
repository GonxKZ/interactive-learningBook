/**
 * Compilar una construcción y saber de qué código sale cada instrucción.
 *
 * Se compila dos veces. Una, con lo que pide el autor y nada más: es lo que se enseña, y lo que vería quien
 * copie la orden. Otra, pidiendo además la información de depuración, que añade al listado de qué línea y
 * qué columna sale cada instrucción. Si las dos no traen el mismo código, la correspondencia no vale y la
 * orden falla.
 *
 * Para unir el listado con los bytes, se pone una etiqueta delante de cada instrucción del segundo listado y
 * se ensambla: la tabla de símbolos dice entonces en qué dirección ha caído cada línea. Ensamblado así, el
 * objeto también tiene que ser igual, byte a byte, que el del autor. A cada dirección se le pregunta con
 * llvm-symbolizer, que sabe además desde dónde se integró una función dentro de otra.
 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { z } from 'zod';
import { CARPETA_DENTRO, ejecutarAislado, TALLER_DENTRO } from '../aislamiento.ts';
import type { Entorno } from '../aislamiento.ts';
import type { PuntoDeUnArchivo } from './intermedia.ts';
import { basesDe, guionDeEnlace, leerListado, MARCA, marcar, sinNumerar } from './listado.ts';
import type { LineaDeListado } from './listado.ts';
import { contenidoDe, leerObjeto } from './objeto.ts';
import type { LineaDeObjeto } from './objeto.ts';

/** Lo que ha ido mal al generar una capa, dicho para el autor. */
export class NoSePuedeRadiografiar extends Error {
  override readonly name = 'NoSePuedeRadiografiar';
}

export interface Taller {
  readonly entorno: Entorno;
  /** Una copia de la carpeta de los rayos X. */
  readonly carpeta: string;
}

const SEGUNDOS = 300;
const MEMORIA_MIB = 4096;
/** El compilador da muchas vueltas a un mismo error: con las primeras líneas basta. */
const LINEAS_DE_ERROR = 12;

/** Ejecuta un guion dentro del aislamiento con una carpeta de trabajo y devuelve lo que haya que leer de ella. */
export async function enElTaller<T>(
  { entorno, carpeta }: Taller,
  usar: (ejecutar: (guion: string, que: string) => Promise<void>, ruta: (nombre: string) => string) => Promise<T>,
): Promise<T> {
  const taller = await mkdtemp(join(tmpdir(), 'estratos-rayosx-'));
  const ejecutar = async (guion: string, que: string): Promise<void> => {
    const { codigo, errores, cortado } = await ejecutarAislado(entorno, {
      carpeta,
      taller,
      orden: `set -e\nT=${TALLER_DENTRO}\n${guion}`,
      segundos: SEGUNDOS,
      memoriaMiB: MEMORIA_MIB,
      gpu: false,
    });
    if (cortado !== null) throw new NoSePuedeRadiografiar(`${que} se ha pasado de ${cortado}`);
    if (codigo === 0) return;
    const lineas = errores.trim().split('\n');
    const mas = lineas.length > LINEAS_DE_ERROR ? '\n…' : '';
    throw new NoSePuedeRadiografiar(`${que} ha fallado:\n${lineas.slice(0, LINEAS_DE_ERROR).join('\n')}${mas}`);
  };
  try {
    return await usar(ejecutar, (nombre) => join(taller, nombre));
  } finally {
    await rm(taller, { recursive: true, force: true });
  }
}

export interface Compilacion {
  /** El compilador con sus opciones, sin decirle qué tiene que escribir. */
  readonly compilador: string;
  readonly archivo: string;
  readonly desensamblador: string;
}

export interface LineaCompilada {
  readonly linea: LineaDeListado;
  /** Dónde ha caído, contando su sección; `null` si no es una instrucción. */
  readonly direccion: number | null;
  /** Del más interior al más exterior. */
  readonly puntos: readonly PuntoDeUnArchivo[];
}

export interface Compilado {
  readonly listado: readonly LineaCompilada[];
  readonly objeto: readonly LineaDeObjeto[];
  /** Dónde empieza cada sección al contar direcciones. */
  readonly bases: ReadonlyMap<string, number>;
}

const respuesta = z.object({
  Address: z.string(),
  Symbol: z.array(z.object({ FileName: z.string(), Line: z.int(), Column: z.int() })).default([]),
});

/** De cada dirección, de qué puntos del código sale. */
function leerRespuestas(texto: string): ReadonlyMap<number, readonly PuntoDeUnArchivo[]> {
  return new Map(
    texto
      .split('\n')
      .filter((linea) => linea !== '')
      .map((linea) => {
        const { Address, Symbol: simbolos } = respuesta.parse(JSON.parse(linea));
        const puntos = simbolos.map(({ FileName, Line, Column }) => ({
          archivo: FileName.replace(`${CARPETA_DENTRO}/`, ''),
          linea: Line,
          columna: Column,
        }));
        return [Number.parseInt(Address, 16), puntos];
      }),
  );
}

const iguales = (unas: readonly string[], otras: readonly string[]): string | null => {
  const donde = unas.findIndex((una, indice) => una !== otras[indice]);
  if (donde !== -1) return `«${unas[donde]?.trim() ?? ''}» y «${otras[donde]?.trim() ?? 'nada'}»`;
  return unas.length === otras.length ? null : `«nada» y «${otras[unas.length]?.trim() ?? ''}»`;
};

export function compilar(taller: Taller, compilacion: Compilacion): Promise<Compilado> {
  const { compilador, archivo, desensamblador } = compilacion;
  return enElTaller(taller, async (ejecutar, ruta) => {
    const leer = (nombre: string): Promise<string> => readFile(ruta(nombre), 'utf8');
    await ejecutar(
      [
        `${compilador} -S -o $T/limpio.s ${archivo}`,
        `${compilador} -g -S -o $T/depurado.s ${archivo} 2>/dev/null`,
        `${compilador} -c -o $T/limpio.o ${archivo} 2>/dev/null`,
        `${desensamblador} $T/limpio.o > $T/limpio.txt`,
      ].join('\n'),
      `«${compilador} -S ${archivo}»`,
    );
    const depurado = await leer('depurado.s');
    const [limpio, conDepuracion] = [leerListado(await leer('limpio.s')), leerListado(depurado)];
    const cambia = iguales(sinNumerar(limpio), sinNumerar(conDepuracion));
    if (cambia !== null) {
      throw new NoSePuedeRadiografiar(
        `«${compilador}» genera otro código al pedirle información de depuración (${cambia}), así que no se sabe de dónde sale cada línea`,
      );
    }
    await writeFile(ruta('marcado.s'), marcar(depurado, conDepuracion));
    await writeFile(ruta('guion.ld'), guionDeEnlace(conDepuracion.conCodigo));
    await ejecutar(
      [
        `${compilador} -c -o $T/marcado.o $T/marcado.s`,
        `${desensamblador} $T/marcado.o > $T/marcado.txt`,
        `ld.lld -T $T/guion.ld -e 0 --unresolved-symbols=ignore-all --noinhibit-exec --no-relax --no-gc-sections -o $T/marcado.elf $T/marcado.o`,
        `llvm-nm --defined-only $T/marcado.elf | awk '$3 ~ /^${MARCA}/ {print "0x" $1, $3}' > $T/marcas.txt`,
        `cut -d' ' -f1 $T/marcas.txt | llvm-symbolizer --obj=$T/marcado.elf --inlines --output-style=JSON > $T/puntos.txt`,
      ].join('\n'),
      `buscar de dónde sale cada instrucción de «${compilador} ${archivo}»`,
    );
    const objeto = leerObjeto(await leer('limpio.txt'));
    const difiere = iguales(contenidoDe(objeto), contenidoDe(leerObjeto(await leer('marcado.txt'))));
    if (difiere !== null) {
      throw new NoSePuedeRadiografiar(
        `el listado y el objeto de «${compilador}» no tienen los mismos bytes (${difiere}), así que no se sabe de dónde sale cada uno`,
      );
    }
    const direcciones = new Map(
      (await leer('marcas.txt'))
        .split('\n')
        .filter((linea) => linea !== '')
        .map((linea) => {
          const [direccion = '', marca = ''] = linea.split(' ');
          return [Number(marca.slice(MARCA.length)), Number.parseInt(direccion, 16)];
        }),
    );
    const puntos = leerRespuestas(await leer('puntos.txt'));
    const listado = limpio.lineas.map((linea, posicion): LineaCompilada => {
      const direccion = direcciones.get(conDepuracion.lineas[posicion]?.indice ?? -1) ?? null;
      return { linea, direccion, puntos: direccion === null ? [] : (puntos.get(direccion) ?? []) };
    });
    // Dos lecturas de la misma información por caminos distintos: el listado y la tabla del objeto.
    for (const [posicion, { linea, puntos: segunElObjeto }] of listado.entries()) {
      const escrito = conDepuracion.lineas[posicion]?.punto ?? null;
      const [leido] = segunElObjeto;
      // La línea 0 es la forma que tiene el objeto de no decir ninguna: le pasa a «endbr64» con ASan.
      if (escrito === null || leido === undefined || leido.linea === 0) continue;
      if (escrito.linea !== leido.linea || escrito.columna !== leido.columna) {
        throw new NoSePuedeRadiografiar(
          `el listado sitúa «${linea.texto.trim()}» en ${String(escrito.linea)}:${String(escrito.columna)} y el objeto, en ${String(leido.linea)}:${String(leido.columna)}, así que no se sabe de dónde sale`,
        );
      }
    }
    return { listado, objeto, bases: basesDe(conDepuracion.conCodigo) };
  });
}
