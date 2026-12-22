import { describe, expect, it } from 'vitest';
import { ENTORNO, ESCENAS, escena } from './escenas.ts';
import type { IdEscena } from './escenas.ts';
import { leerTexto, octetosDe } from './glibc.ts';
import { balance, comparten, ejecutar, perdidos } from './maquina.ts';
import type { Estado } from './maquina.ts';
import { porQueNoVale, textoDe } from './programa.ts';
import type { Programa } from './programa.ts';

const correr = (id: IdEscena): readonly Estado[] => ejecutar(escena(id).programa, ENTORNO);
const ultimoDe = (estados: readonly Estado[]): Estado => {
  const estado = estados.at(-1);
  if (estado === undefined) throw new Error('una ejecución tiene al menos el estado inicial');
  return estado;
};
const salidasDe = (estados: readonly Estado[]): readonly string[] =>
  estados.flatMap(({ salida }) =>
    salida === null ? [] : [new TextDecoder().decode(Uint8Array.from(salida))],
  );

describe('las escenas del capítulo', () => {
  it('tienen nombres distintos', () => {
    expect(new Set(ESCENAS.map(({ id }) => id)).size).toBe(ESCENAS.length);
  });

  it.each(ESCENAS)('la de $id dice cómo se llama y qué hay que hacer', ({ titulo, invitacion }) => {
    expect(titulo).toMatch(/^\p{Lu}/u);
    expect(invitacion).toMatch(/^\p{Lu}.+\.$/u);
  });

  it('en la del apodo, glibc se entera de la falta dos instrucciones después', () => {
    const estados = correr('el-apodo');
    expect(balance(estados)).toEqual({ falta: 3, sintoma: 5 });
    expect(estados.at(-1)?.fin).toEqual({ clase: 'aborta', mensaje: 'free(): invalid size' });
  });

  it('la del saldo es lejos.c: nadie se entera y el saldo sale cambiado', () => {
    const estados = correr('saldo-ajeno');
    expect(balance(estados)).toEqual({ falta: 5, sintoma: null });
    expect(salidasDe(estados)).toEqual(['a del reino.']);
  });

  it('en la del otro dueño, el puntero viejo lee y estropea lo de la partícula nueva', () => {
    const estados = correr('otro-dueno');
    expect(salidasDe(estados)).toEqual(['la 7 está en 10, 20', 'la 8 está en 300', 'ups']);
    expect(balance(estados).sintoma).toBeNull();
  });

  it('la de las dos liberaciones acaba con un bloque de dos dueños', () => {
    const estados = correr('dos-veces');
    expect(salidasDe(estados)).toEqual(['van dos y se cae']);
    expect(comparten(ultimoDe(estados))).toHaveLength(1);
  });

  it('la de los restos entrega un bloque con la clave del dueño anterior a partir del byte 16', () => {
    const estados = correr('lo-que-dejo-el-anterior');
    const pedido = estados.find(({ paso }) => paso === 4);
    const nota = pedido?.objetos.at(-1);
    expect(nota?.escritos.size).toBe(0);
    expect(pedido && nota && leerTexto(pedido.monton, nota.en + 16).bytes).toEqual(
      octetosDe('ave: abracadabra').slice(0, -1),
    );
    expect(ultimoDe(estados).faltas).toMatchObject([{ clase: 'lee-sin-escribir' }]);
  });

  it('la libre empieza con las seis líneas del ejercicio, y sin ningún error', () => {
    expect(textoDe(escena('libre').programa)).toEqual([
      'char *a = malloc(24);',
      'strcpy(a, "hola");',
      'char *b = malloc(24);',
      'strcpy(b, "abracadabra");',
      'puts(a);',
      'free(a);',
    ]);
    const estados = correr('libre');
    expect(salidasDe(estados)).toEqual(['hola']);
    expect(balance(estados)).toEqual({ falta: null, sintoma: null });
  });

  it('con esas seis líneas hay cuatro órdenes en los que `puts(a)` enseña lo de `b`', () => {
    const ordenes = (quedan: Programa): readonly Programa[] =>
      quedan.length === 0
        ? [[]]
        : quedan.flatMap((una, i) => ordenes(quedan.toSpliced(i, 1)).map((resto) => [una, ...resto]));
    const leenLoDeB = ordenes(escena('libre').programa)
      .filter((programa) => porQueNoVale(programa) === null)
      .filter((programa) => salidasDe(ejecutar(programa, ENTORNO)).includes('abracadabra'));
    expect(leenLoDeB.map((programa) => textoDe(programa).indexOf('strcpy(a, "hola");') + 1)).toEqual([
      2, 3, 4, 6,
    ]);
    for (const programa of leenLoDeB) {
      const texto = textoDe(programa);
      expect(texto.indexOf('free(a);')).toBeLessThan(texto.indexOf('char *b = malloc(24);'));
    }
  });

  it('ninguna pierde un bloque sin querer', () => {
    for (const { id } of ESCENAS) {
      for (const estado of correr(id)) expect(perdidos(estado), id).toEqual([]);
    }
  });
});
