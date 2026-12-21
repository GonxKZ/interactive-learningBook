import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { dondeDifieren, esqueleto, respetaElOriginal } from './ortografia.ts';

/* La regla, escrita aquí otra vez y aparte del código que la aplica. */
const TILDE = '\u0301';
const VIRGULILLA = '\u0303';
const DIERESIS = '\u0308';
const DE_LA_LISTA = [TILDE, VIRGULILLA, DIERESIS];

/** Las marcas que la regla deja poner sobre un carácter que no llevaba ninguna. */
function marcasAdmitidas(caracter: string): readonly string[] {
  return [
    ...('aeiouAEIOU'.includes(caracter) ? [TILDE] : []),
    ...('nN'.includes(caracter) ? [VIRGULILLA] : []),
    ...('uU'.includes(caracter) ? [DIERESIS] : []),
  ];
}

/** Grave, caron, cedilla, tachado, la raya de «≮» y «≠», y dos invisibles. */
const FUERA_DE_LA_LISTA = [0x0300, 0x030c, 0x0327, 0x0336, 0x0338, 0x034f, 0xfe0f].map((punto) =>
  String.fromCodePoint(punto),
);
const cualquierMarca = fc.constantFrom(...DE_LA_LISTA, ...FUERA_DE_LA_LISTA);

/** Letras sin marca, cifras y los signos que se pueden negar con una marca: «<», «>», «=» y «-». */
const ALFABETO = Array.from('aeiouAEIOUnNbcdfhlmrstzHLMS0123456789 -<>=%.,()+/?!¿¡\n');
const textoLlano = fc.string({ unit: fc.constantFrom(...ALFABETO), minLength: 1, maxLength: 40 });

/** Otros caracteres que podrían colarse: signos de apertura, espacios raros y letras de otros alfabetos. */
const OTROS = Array.from('ab¿¡<>=-?! \u00A0\u200B\u0430\u03BF');

/** Textos con marcas de otras lenguas, signos negados y cualquier carácter de Unicode. */
const RICOS = [...ALFABETO, ...DE_LA_LISTA, ...FUERA_DE_LA_LISTA, ...Array.from('áñüöÖ≮≠çèǘőćÅ')];
const textoRico = fc.string({
  unit: fc.oneof(fc.constantFrom(...RICOS), fc.string({ unit: 'binary', minLength: 1, maxLength: 1 })),
});

/** Pone `extra` detrás del carácter `i` de un texto llano (sus caracteres ocupan una unidad cada uno). */
function detrasDe(texto: string, i: number, extra: string): string {
  return texto.slice(0, i + 1) + extra + texto.slice(i + 1);
}

/** Si el corregido escribe uno de los dos apellidos con «ö», el caso no sirve para probar un rechazo. */
const nombraUnApellido = (texto: string): boolean => /Löf|Hölzle/u.test(texto.normalize('NFC'));

const ESTADOS = ['sin marca', 'ya la traía', 'se la pone'] as const;

/** Un original y su corrección: cada letra sigue igual, ya traía su marca o la recibe ahora. */
const correccionValida = fc
  .array(fc.tuple(fc.constantFrom(...ALFABETO), fc.constantFrom(...ESTADOS), fc.nat()), {
    minLength: 1,
    maxLength: 40,
  })
  .map((letras) => {
    let original = '';
    let corregido = '';
    for (const [caracter, estado, n] of letras) {
      const marcas = marcasAdmitidas(caracter);
      const marca = marcas[n % Math.max(marcas.length, 1)] ?? '';
      original += caracter + (estado === 'ya la traía' ? marca : '');
      corregido += caracter + (estado === 'sin marca' ? '' : marca);
    }
    return { original, corregido };
  });

describe('respetaElOriginal', () => {
  test.prop([correccionValida])(
    'poner tildes, eñes y diéresis donde caben respeta el original, y volver atrás no',
    ({ original, corregido }) => {
      expect(respetaElOriginal(original, corregido)).toBe(true);
      expect(respetaElOriginal(original.normalize('NFC'), corregido.normalize('NFC'))).toBe(true);
      expect(dondeDifieren(original, corregido)).toBeNull();
      expect(respetaElOriginal(corregido, original)).toBe(corregido === original);
    },
  );

  test.prop([textoLlano, fc.nat(), fc.constantFrom(...FUERA_DE_LA_LISTA)])(
    'una marca que no está en la lista se rechaza, vaya donde vaya',
    (texto, n, marca) => {
      const corregido = detrasDe(texto, n % texto.length, marca);
      expect(respetaElOriginal(texto, corregido)).toBe(false);
      expect(respetaElOriginal(texto, corregido.normalize('NFC'))).toBe(false);
      expect(dondeDifieren(texto, corregido)?.motivo).toBe('pone una marca que la regla no admite');
    },
  );

  test.prop([textoLlano, fc.constantFrom('<', '>', '=', '-', '->'), textoLlano])(
    'negar «<», «>», «=» o «->» se rechaza',
    (antes, signo, despues) => {
      const negado = antes + `${signo}\u0338`.normalize('NFC') + despues;
      expect(respetaElOriginal(antes + signo + despues, negado)).toBe(false);
    },
  );

  test.prop([textoLlano, fc.nat(), fc.constantFrom(...DE_LA_LISTA)])(
    'una marca de la lista sobre una letra que no la admite se rechaza',
    (texto, n, marca) => {
      const i = n % texto.length;
      fc.pre(!marcasAdmitidas(texto.charAt(i)).includes(marca));
      const corregido = detrasDe(texto, i, marca);
      fc.pre(!nombraUnApellido(corregido));
      expect(respetaElOriginal(texto, corregido)).toBe(false);
      expect(dondeDifieren(texto, corregido)?.motivo).toBe('pone una marca que la regla no admite');
    },
  );

  test.prop([
    textoLlano,
    fc.constantFrom('Löf', 'Hölzle'),
    textoLlano,
    fc.constantFrom(...FUERA_DE_LA_LISTA),
  ])(
    'tampoco se admite otra marca dentro de los dos apellidos ni a su lado',
    (antes, apellido, despues, marca) => {
      const texto = antes + apellido + despues;
      for (let i = 0; i < texto.length; i += 1) {
        expect(respetaElOriginal(texto, detrasDe(texto, i, marca))).toBe(false);
      }
    },
  );

  test.prop([textoLlano, fc.nat(), fc.array(cualquierMarca, { minLength: 2, maxLength: 6 })])(
    'dos marcas o más sobre la misma letra se rechazan, aunque cada una cupiera sola',
    (texto, n, marcas) => {
      const corregido = detrasDe(texto, n % texto.length, marcas.join(''));
      expect(respetaElOriginal(texto, corregido)).toBe(false);
      expect(dondeDifieren(texto, corregido)?.motivo).toBe('pone una marca que la regla no admite');
    },
  );

  test.prop([textoLlano, fc.nat(), fc.constantFrom(...OTROS), fc.constantFrom('cambia', 'quita', 'añade')])(
    'cambiar, quitar o añadir un carácter se rechaza',
    (texto, n, otro, operacion) => {
      const i = n % texto.length;
      const corregido =
        texto.slice(0, i) +
        (operacion === 'quita' ? '' : otro) +
        texto.slice(operacion === 'añade' ? i : i + 1);
      fc.pre(corregido !== texto);
      expect(respetaElOriginal(texto, corregido)).toBe(false);
      expect(dondeDifieren(texto, corregido)?.motivo).toBe('cambia, quita o añade un carácter');
    },
  );

  test.prop([correccionValida, fc.nat(), fc.option(cualquierMarca)])(
    'quitar o cambiar una marca que traía el original se rechaza',
    ({ corregido: conMarcas }, n, otra) => {
      const caracteres = conMarcas.split(/(?=\P{M})/u);
      const marcados = caracteres.flatMap((caracter, i) => (caracter.length > 1 ? [i] : []));
      fc.pre(marcados.length > 0);
      const i = marcados[n % marcados.length] ?? 0;
      const antes = caracteres[i] ?? '';
      const ahora = antes.charAt(0) + (otra ?? '');
      fc.pre(ahora !== antes);
      const corregido = [...caracteres.slice(0, i), ahora, ...caracteres.slice(i + 1)].join('');
      expect(respetaElOriginal(conMarcas, corregido)).toBe(false);
      expect(dondeDifieren(conMarcas, corregido)?.motivo).toBe(
        'quita o cambia una marca que ya traía el original',
      );
    },
  );

  test.prop([textoRico])('un texto se respeta a sí mismo en cualquier forma de normalización', (texto) => {
    expect(respetaElOriginal(texto, texto)).toBe(true);
    expect(respetaElOriginal(texto.normalize('NFC'), texto.normalize('NFD'))).toBe(true);
    expect(respetaElOriginal(texto.normalize('NFD'), texto.normalize('NFC'))).toBe(true);
  });

  test.prop([textoRico, textoRico])(
    'la forma de normalización no cambia el veredicto',
    (original, corregido) => {
      expect(respetaElOriginal(original.normalize('NFD'), corregido.normalize('NFC'))).toBe(
        respetaElOriginal(original, corregido),
      );
    },
  );
});

describe('esqueleto', () => {
  test.prop([correccionValida])(
    'un texto y una corrección que lo respeta tienen el mismo esqueleto',
    (pareja) => {
      expect(esqueleto(pareja.corregido)).toBe(esqueleto(pareja.original));
    },
  );

  test.prop([textoRico])(
    'quita la marca de las letras que la regla deja escribir y conserva todo lo demás',
    (texto) => {
      const esperado = texto
        .normalize('NFD')
        .replace(/([aeiouAEIOU])\u0301(?!\p{M})|([nN])\u0303(?!\p{M})|([uUo])\u0308(?!\p{M})/gu, '$1$2$3');
      expect(esqueleto(texto).normalize('NFD')).toBe(esperado);
    },
  );

  test.prop([textoRico])('da un texto en NFC, sea cual sea la forma de entrada', (texto) => {
    expect(esqueleto(texto.normalize('NFD'))).toBe(esqueleto(texto.normalize('NFC')));
    expect(esqueleto(texto)).toBe(esqueleto(texto).normalize('NFC'));
  });

  test.prop([textoRico])('el esqueleto de un esqueleto es el mismo', (texto) => {
    expect(esqueleto(esqueleto(texto))).toBe(esqueleto(texto));
  });
});
