import { describe, expect, it } from 'vitest';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { mesaDeLaCima as MESA, programa } from './instrumento.ts';
import type { Configuracion, Estado } from './motor.ts';
import { motor } from './motor.ts';

interface Final {
  readonly estado: Estado;
  readonly terminada: boolean;
}

const final = (configuracion: Configuracion): Final => ({
  estado: terminar(motor, motor.iniciar(configuracion)),
  terminada: true,
});

/** Lo que el lector lee como respuesta buena, y su explicación. Sin finales, los de la propia escena. */
function respuesta(id: string, ...otros: readonly Final[]) {
  const escena = MESA.escenarios.find((escenario) => escenario.id === id);
  const prediccion = escena?.prediccion;
  if (escena === undefined || prediccion === undefined) throw new Error(`«${id}» no pregunta nada`);
  const una = otros[0] ?? final(escena.configuracion);
  const leer = (correcta: number, explicacion: string) => ({
    opcion: prediccion.opciones[correcta],
    explicacion: explicacion.replaceAll('\u202F', '_'),
  });
  if (prediccion.segun === 'esta-historia') {
    return leer(prediccion.correcta([una]), prediccion.explicacion([una]));
  }
  if (prediccion.segun !== 'las-dos-historias' || escena.comparar === undefined) {
    throw new Error(`«${id}» pregunta de una manera que esta prueba no conoce`);
  }
  const otra = otros[1] ?? final(escena.comparar.configuracion);
  return leer(prediccion.correcta([una, otra]), prediccion.explicacion([una, otra]));
}

const con = (escrito: string): Final => final({ programa: programa(escrito) });

const LLENO = 'a=60000 b=60000 c=60000 d=60000';
// Son funciones para que el motor solo trabaje dentro de una prueba, y no al cargar este archivo.
const baja = (): Final => con(`${LLENO} -a -b -c -d`);
const noBaja = (): Final => con(LLENO);

describe('las respuestas de cada escena', () => {
  it('sin free(malloc(1)), lo que queda arriba son las tablas de la caché', () => {
    const { opcion, explicacion } = respuesta('una-linea-de-mas');
    expect(opcion).toBe('Un trozo que no ha pedido el programa');
    expect(explicacion).toContain('Sin la línea, el montón acaba en 311_296 bytes, y con ella, en 135_168.');
  });

  it.each([
    [/^El bloque `d`/u, noBaja],
    [/^El bloque `p`/u, () => con('z=1 -z p=40 -p')],
    [/^Nada/u, () => final({ programa: [] })],
  ])('%s, si acabara de otra manera', (opcion, sin) => {
    expect(respuesta('una-linea-de-mas', sin(), baja()).opcion).toMatch(opcion);
  });

  it('liberar en un orden o en otro deja el mismo montón, con distintas llamadas', () => {
    const { opcion, explicacion } = respuesta('de-arriba-abajo');
    expect(opcion).toBe('Acaban igual');
    const [abajo, arriba] = [...explicacion.matchAll(/(\d+)(?: llamadas|, porque)/gu)].map(([, n]) =>
      Number(n),
    );
    expect(abajo).toBeLessThan(arriba ?? 0);
  });

  it('gana la que acabe más abajo', () => {
    expect(respuesta('de-arriba-abajo', baja(), noBaja()).opcion).toBe('La que libera desde abajo');
    expect(respuesta('de-arriba-abajo', noBaja(), baja()).opcion).toBe('La que libera desde arriba');
  });

  it('con un bloque vivo encima, malloc_trim deja solo las dos páginas de las puntas', () => {
    const { opcion, explicacion } = respuesta('uno-vivo-arriba');
    expect(opcion).toMatch(/^Sí, la de las páginas/u);
    expect(explicacion).toMatch(/^Los cuatro bloques tocaban \d\d páginas y quedan 2,/u);
    expect(explicacion).toMatch(/El montón sigue midiendo \d{3}_\d{3} bytes y ocupa \d\d KiB,/u);
  });

  it('sin malloc_trim, detrás de los cuatro sigue estando toda la memoria', () => {
    const sinRecortar = con(`z=1 -z ${LLENO} e=1000 -a -b -c -d`);
    expect(respuesta('uno-vivo-arriba', sinRecortar).opcion).toMatch(/^Sí, toda/u);
    expect(respuesta('uno-vivo-arriba', noBaja()).opcion).toMatch(/^No/u);
  });

  it('la segunda vez, los doscientos mil bytes se quedan en el montón', () => {
    const { opcion, explicacion } = respuesta('dos-veces-lo-mismo');
    expect(opcion).toBe('Se queda en el montón');
    expect(explicacion).toContain('401_376 bytes');
    expect(respuesta('dos-veces-lo-mismo', con('a=200000 -a')).opcion).toBe('Vuelve entera al sistema');
  });
});

describe('el ejercicio de liberar en otro orden', () => {
  it('soltando el pequeño al final, el montón baja 176 128 bytes', () => {
    const lleno = con(`p=24 ${LLENO}`);
    const vacio = con(`p=24 ${LLENO} -a -b -c -d -p`);
    expect(lleno.estado.fin - vacio.estado.fin).toBe(176_128);
  });
});

describe('cómo se escribe un programa', () => {
  it('con un igual se pide, con un guion se libera y «trim» recorta', () => {
    expect(programa('a=100 -a trim')).toEqual([
      { tipo: 'pedir', nombre: 'a', bytes: 100 },
      { tipo: 'liberar', nombre: 'a' },
      { tipo: 'recortar' },
    ]);
  });
});
