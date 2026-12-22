import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { CLASES_DE_ELEMENTO, claseDe } from '#dominio/conexiones/conexiones.ts';
import { LIBRO } from './_pruebas/libro-pequeno.ts';
import { prepararMotor } from './motor.ts';
import type { Nombrado } from './nombrados.ts';
import { esPalabraVacia, palabrasDe, plegar } from './texto.ts';

const motor = prepararMotor(LIBRO);

/** Todos los textos de un nombrado por los que puede salir, y en qué campo está cada uno. */
function textosDe(nombrado: Nombrado): ReadonlyMap<string, string> {
  const explicados = LIBRO.filter(({ elemento }) => nombrado.explica.includes(elemento));
  return new Map([
    ...explicados.flatMap(({ titulo, alias }) =>
      [titulo, ...alias].map((texto) => [texto, 'explica'] as const),
    ),
    ...nombrado.datos.map((texto) => [texto, 'datos'] as const),
    ...nombrado.alias.map((texto) => [texto, 'otro-nombre'] as const),
    [nombrado.titulo, 'titulo'] as const,
  ]);
}

/** Lo que escribiría alguien: palabras sueltas de los nombres del libro, a veces a medias o en mayúsculas. */
const palabraDelLibro = fc.constantFrom(
  ...LIBRO.flatMap(({ titulo, alias, datos }) => [titulo, ...alias, ...datos]).flatMap((texto) =>
    texto.split(/\s+/u),
  ),
);
const consulta = fc.oneof(
  fc
    .tuple(fc.array(palabraDelLibro, { minLength: 1, maxLength: 4 }), fc.nat(6), fc.boolean())
    .map(([palabras, recorte, mayusculas]) => {
      const texto = palabras.join(' ');
      const escrito = recorte > 0 ? texto.slice(0, Math.max(1, texto.length - recorte)) : texto;
      return mayusculas ? escrito.toUpperCase() : escrito;
    }),
  fc.string({ maxLength: 12 }),
);
const clases = fc.subarray([...CLASES_DE_ELEMENTO], { maxLength: 4 });

/** Una errata en una palabra: cambiar, quitar, poner o intercambiar una letra. */
const errata = fc
  .tuple(
    fc.nat(),
    fc.constantFrom('cambia', 'quita', 'pone', 'intercambia'),
    fc.constantFrom(...Array.from('aeiouxz')),
  )
  .map(([donde, clase, letra]) => (palabra: string): string => {
    const i = donde % (palabra.length - 1);
    switch (clase) {
      case 'cambia':
        return `${palabra.slice(0, i)}${letra}${palabra.slice(i + 1)}`;
      case 'quita':
        return `${palabra.slice(0, i)}${palabra.slice(i + 1)}`;
      case 'pone':
        return `${palabra.slice(0, i)}${letra}${palabra.slice(i)}`;
      case 'intercambia':
        return `${palabra.slice(0, i)}${palabra.charAt(i + 1)}${palabra.charAt(i)}${palabra.slice(i + 2)}`;
    }
  });

describe('leyes del buscador de nombres', () => {
  test.prop([fc.shuffledSubarray([...LIBRO], { minLength: LIBRO.length }), consulta])(
    'el orden en que llega el libro no cambia la respuesta',
    (barajado, texto) => {
      const consultada = { texto, clases: [], maximo: 50 };
      expect(prepararMotor(barajado).buscar(consultada)).toEqual(motor.buscar(consultada));
    },
  );

  test.prop([consulta, clases, fc.nat(30)])(
    'nunca más de lo pedido, nunca repetidos y solo de las clases pedidas',
    (texto, pedidas, maximo) => {
      const hallazgos = motor.buscar({ texto, clases: pedidas, maximo });
      const elementos = hallazgos.map(({ elemento }) => elemento);
      expect(hallazgos.length).toBeLessThanOrEqual(maximo);
      expect(new Set(elementos).size).toBe(elementos.length);
      if (pedidas.length > 0) for (const uno of elementos) expect(pedidas).toContain(claseDe(uno));
    },
  );

  test.prop([consulta])('lo resaltado es un texto del propio resultado, en el campo que dice', (texto) => {
    for (const hallazgo of motor.buscar({ texto, clases: [], maximo: 50 })) {
      const nombrado = LIBRO.find(({ elemento }) => elemento === hallazgo.elemento);
      expect(nombrado).toBeDefined();
      if (nombrado === undefined) continue;
      const resaltado = hallazgo.extracto.map((fragmento) => fragmento.texto).join('');
      expect(textosDe(nombrado).get(resaltado)).toBe(hallazgo.coincidencia);
      expect(hallazgo.extracto.some(({ coincide }) => coincide)).toBe(true);
      expect(hallazgo.titulo).toBe(nombrado.titulo);
      expect(hallazgo.contexto).toBe(nombrado.contexto);
    }
  });

  test.prop([fc.constantFrom(...LIBRO), fc.nat(), errata])(
    'una errata en una palabra del título no deja sin encontrarlo',
    (nombrado, cual, equivocar) => {
      const palabras = palabrasDe(nombrado.titulo).filter(
        ({ forma }) => forma.length >= 5 && !esPalabraVacia(forma) && !/\p{N}/u.test(forma),
      );
      const elegida = palabras[cual % Math.max(1, palabras.length)];
      if (elegida === undefined) return;
      const { inicio, fin } = elegida;
      const escrito = `${nombrado.titulo.slice(0, inicio)}${equivocar(plegar(nombrado.titulo.slice(inicio, fin)))}${nombrado.titulo.slice(fin)}`;
      const encontrados = motor
        .buscar({ texto: escrito, clases: [], maximo: 50 })
        .map(({ elemento }) => elemento);
      expect(encontrados).toContain(nombrado.elemento);
    },
  );
});

describe('todo se encuentra por su nombre', () => {
  test.prop([fc.constantFrom(...LIBRO)])('el título exacto lo pone el primero de su clase', (nombrado) => {
    const [primero] = motor.buscar({
      texto: nombrado.titulo,
      clases: [claseDe(nombrado.elemento)],
      maximo: 1,
    });
    expect(primero?.elemento).toBe(nombrado.elemento);
  });
});
