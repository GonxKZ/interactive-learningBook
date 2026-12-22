import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { documento } from './_pruebas/documentos.ts';
import { revisarConTodas } from './catalogo.ts';
import type { Hallazgo } from './documento.ts';

/** Frases que disparan reglas de todas las familias, mezcladas con frases que no disparan ninguna. */
const FRASES = [
  'Cabe destacar que la caché es crucial.',
  'No es lenta, es rápida.',
  'Además, el panorama es fundamental y aborda todo.',
  '¿El resultado? Un desastre.',
  'Sin copias. Sin esperas. Sin sorpresas.',
  'La pila crece; el montón no.',
  'Hay un trade-off entre memoria y tiempo.',
  'Bajo el capó hay un bucle.',
  'El proceso —que ya ha terminado— deja su memoria.',
  'Se llama "pila" porque se apila.',
  'Es rápido, seguro y fiable.',
  'Y ahí está la clave.',
  'En resumen, la memoria se reparte en páginas.',
  'Algunos expertos, entre ellos nadie, creen que es mejor.',
  'Listo 🚀 para lorem ipsum.',
  'El núcleo copia cuatro kilobytes en cada fallo de página.',
  'Un puntero guarda una dirección.',
  'Ritchie escribió el compilador en 1972.',
  'El montón crece hacia arriba y la pila hacia abajo.',
];

const parrafos = fc.array(fc.array(fc.constantFrom(...FRASES), { minLength: 1, maxLength: 5 }), {
  minLength: 1,
  maxLength: 3,
});

/** Contenido que no puede cerrar antes de tiempo lo que lo rodea ni parece marcado. */
const contenido = (letras: readonly string[]): fc.Arbitrary<string> =>
  fc.string({ unit: fc.constantFrom(...letras), minLength: 1, maxLength: 12 });

/** Un fragmento que no es prosa: código, una cita entre comillas o una dirección. */
const opacos = fc.oneof(
  contenido(['a', 'b', 'z', ' ', 'X', 'Y', ';', '.', ',', '—', '"', '«', '?', '¿', 'é', '0']).map(
    (dentro) => `\`${dentro}\``,
  ),
  contenido(['a', 'b', 'z', ' ', 'X', 'Y', ';', '.', ',', '—', '?', '¿', 'é', '0', '🚀']).map(
    (dentro) => `«${dentro}»`,
  ),
  fc
    .string({ unit: fc.constantFrom('a', 'b', 'z', '0', '9', '/', '-'), maxLength: 10 })
    .map((ruta) => `https://ejemplo.org/${ruta}`),
);

/** Lo que importa de un hallazgo para saber si señala lo mismo en el mismo sitio. */
const lugar = ({ regla, gravedad, inicio, fin }: Hallazgo): string => `${regla} ${gravedad} ${inicio}-${fin}`;

/**
 * Con mutation testing esto se repite entero por cada mutante de cualquier regla, siempre con la misma
 * semilla. Ahí bastan unos pocos casos: los demás ya los explora cada ejecución normal.
 */
const CASOS = { numRuns: casos(process.env['STRYKER_MUTATOR_WORKER'] === undefined ? 100 : 10) };

describe('leyes de la revisión', () => {
  test.prop([parrafos, fc.nat(), fc.nat(), opacos], CASOS)(
    'meter código, una cita o una dirección entre dos palabras no cambia lo que se señala en el resto del texto',
    (frasesPorParrafo, cualParrafo, cualEspacio, opaco) => {
      const textos = frasesPorParrafo.map((frases) => frases.join(' '));
      const indice = cualParrafo % textos.length;
      const elegido = textos[indice] ?? '';
      const espacios = [...elegido.matchAll(/ /gu)].map(({ index }) => index);
      fc.pre(espacios.length > 0);
      const espacio = espacios[cualEspacio % espacios.length] ?? 0;
      const conOpaco = textos.with(indice, `${elegido.slice(0, espacio)} ${opaco}${elegido.slice(espacio)}`);

      const antes = documento(...textos);
      const despues = documento(...conOpaco);
      const corte = (antes.bloques[indice]?.inicio ?? 0) + espacio + 1;
      const desplazamiento = despues.archivo.length - antes.archivo.length;
      const mover = (posicion: number): number => (posicion >= corte ? posicion + desplazamiento : posicion);

      // Lo que abarca el sitio donde se mete el fragmento puede cambiar: el código puede ser el sujeto de
      // una frase. Lo demás tiene que quedar exactamente igual.
      const fin = corte + desplazamiento;
      const lejos = ({ inicio, fin: final }: Hallazgo, desde: number, hasta: number): boolean =>
        final <= desde || inicio >= hasta;
      const esperados = revisarConTodas(antes)
        .filter((hallazgo) => lejos(hallazgo, corte - 1, corte))
        .map((hallazgo) => lugar({ ...hallazgo, inicio: mover(hallazgo.inicio), fin: mover(hallazgo.fin) }));
      const obtenidos = revisarConTodas(despues).filter((hallazgo) => lejos(hallazgo, corte - 1, fin));
      expect(obtenidos.map(lugar).sort()).toEqual(esperados.sort());
    },
  );

  test.prop([parrafos], CASOS)(
    'cada hallazgo cita exactamente lo que hay en su sitio del archivo',
    (frasesPorParrafo) => {
      const escrito = documento(...frasesPorParrafo.map((frases) => frases.join(' ')));
      for (const { inicio, fin, fragmento } of revisarConTodas(escrito)) {
        expect(fragmento).toBe(escrito.archivo.slice(inicio, fin));
      }
    },
  );
});
