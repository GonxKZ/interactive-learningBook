/** Cuántos bloques hay ocupados después de cada fotograma, contra lo que imprime el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { motor, ocupados } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/trabajos-del-fotograma/monton/resultados.json', 'utf8')),
);
const contar = pasos.find(({ id }) => id === 'contar')?.salida ?? '';
const filas = [...contar.matchAll(/^ +(\d+) +[\d.]+ MiB +(\d+) +(\d+) \((\d+) MiB\)$/gmu)].map(
  ([, ...cifras]) => cifras.map(Number),
);

const TRES: Configuracion = { enVuelo: 3, despiste: false };

/** La historia hasta que se cumpla algo, con lo que se ha contado. */
function hasta(
  configuracion: Configuracion,
  para: (estado: Estado) => boolean = () => false,
): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let toca = motor.siguiente(estado); toca !== null && !para(estado); toca = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, toca);
    dicho.push(paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' '));
    ({ estado } = paso);
  }
  return { estado, dicho };
}
const incumple = (estado: Estado): readonly string[] =>
  motor.invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);

describe('los bloques del capítulo', () => {
  it('después de cada fotograma hay los mismos que en la tabla', () => {
    expect(filas).toHaveLength(6);
    for (const [fotograma, , total, mebibytes] of filas) {
      const { estado } = hasta(TRES, ({ pedidos, rondas }) => pedidos === fotograma && rondas === 0);
      expect([fotograma, ocupados(estado), 2 * ocupados(estado)]).toEqual([fotograma, total, mebibytes]);
    }
  });

  it('el cerrojo se coge las mismas veces', () => {
    const { estado } = hasta(TRES);
    const [, peticiones, veces] = /(\d+) peticiones, (\d+) veces el cerrojo/u.exec(contar) ?? [];
    expect([estado.peticiones, estado.cerrojo]).toEqual([Number(peticiones), Number(veces)]);
  });

  it('con uno en vuelo basta con los de un fotograma, y con cuatro hacen falta cuatro veces más', () => {
    expect([1, 2, 3, 4].map((enVuelo) => hasta({ ...TRES, enVuelo }).estado.maximo)).toEqual([
      18, 36, 54, 72,
    ]);
  });
});

describe('una etiqueta equivocada', () => {
  const { estado, dicho } = hasta({ enVuelo: 3, despiste: true });

  it('acaba con la GPU leyendo lo de otro, permita los que permita en vuelo', () => {
    for (const enVuelo of [2, 3, 4]) {
      const { leido, pisado } = hasta(
        { enVuelo, despiste: true },
        (uno) => uno.leido !== null && uno.leido.ajeno !== null,
      ).estado;
      expect(leido).toEqual({
        fotograma: enVuelo + 1,
        suyos: 17,
        ajeno: { bloque: pisado?.bloque, de: enVuelo + 2 },
      });
    }
  });

  it('rompe las dos promesas, y sin despiste no se rompe ninguna', () => {
    expect(incumple(estado)).toEqual([
      'nadie recibe un bloque que todavía hace falta',
      'la GPU encuentra en cada bloque lo que dejó su fotograma',
    ]);
    expect(incumple(hasta(TRES).estado)).toEqual([]);
  });

  it('se cuenta en cuatro frases, desde que se pone hasta que se dibuja', () => {
    const suyas = dicho
      .flatMap((parrafo) => parrafo.split(/(?<=\.) /u))
      .filter((frase) => /equivoca|era del|Ha leído/u.test(frase));
    expect(suyas).toEqual([
      'Uno se equivoca, y a un bloque le pone la etiqueta del 2.',
      'Uno de ellos era del 4.',
      'Pero el bloque 3 era del 4, que todavía no ha terminado con él.',
      'Ha leído lo del 5, y lo ha dibujado.',
    ]);
  });

  it('la ficha del bloque habla de lo que va a pasar, y luego de lo que ha pasado', () => {
    const explica = (uno: Estado): string | undefined => motor.examinar(uno, 'bloque/3')?.explicacion;
    expect(explica(hasta({ enVuelo: 3, despiste: true }, ({ pisado }) => pisado !== null).estado)).toBe(
      'Lo pidió el hilo 1. El fotograma 4 no había terminado con él, y se va a encontrar con datos de otro.',
    );
    expect(explica(estado)).toBe(
      'Lo pidió el hilo 1. El fotograma 4 no había terminado con él, y al dibujarlo la GPU ha leído aquí lo del 5.',
    );
  });
});

it('las peticiones no se cuentan con el primer fotograma a medias, porque no se sabe cuántas van', () => {
  const explica = (rondas: number): string | undefined =>
    motor.examinar(
      hasta(TRES, (uno) => uno.pedidos === 1 || (uno.pedidos === 0 && uno.rondas === rondas)).estado,
      'cerrojo',
    )?.explicacion;
  expect(explica(2)).toBe('Una por cada bloque que se pide y otra por cada etiqueta que se libera.');
  expect(explica(3)).toContain(`se ha pedido memoria ${numeroEscrito(30_000)} veces`);
});

it('cuenta los dos primeros fotogramas', () => {
  expect(hasta(TRES, ({ pedidos }) => pedidos === 2).dicho).toEqual([
    'Los seis hilos piden su primer bloque para el fotograma 1. Cada vez hay que coger el cerrojo.',
    'A los seis se les acaba y piden otro. Entre medias, cada uno ha sacado más de dos mil objetos sin tocar el cerrojo.',
    'Piden el tercero, y ya no les hace falta más. A cada uno le sobran unas cuatro quintas partes.',
    'Empieza el fotograma 2, y los hilos piden bloques con su etiqueta. Los del 1 siguen ocupados, porque la GPU no ha terminado con él.',
  ]);
});
