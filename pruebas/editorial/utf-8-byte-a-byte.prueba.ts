import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { estadoDelPaso, PASOS } from '#contenido/laminas/lam-utf-8-byte-a-byte/casos.ts';
import lamina from '#contenido/laminas/lam-utf-8-byte-a-byte/lamina.ts';
import { montaje } from '#contenido/laminas/lam-utf-8-byte-a-byte/montaje.ts';
import {
  bytesDe,
  conBytes,
  deCaracter,
  esValido,
  repartido,
  reparto,
} from '#contenido/laminas/lam-utf-8-byte-a-byte/reparto.ts';
import type { EstadoDelReparto } from '#contenido/laminas/lam-utf-8-byte-a-byte/reparto.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, V3 } from '#dominio/montaje/montaje.ts';

/** Cualquier carácter de verdad. `grapheme` no vale: daría varios puntos de código juntos. */
const caracter = fc.string({ unit: 'binary', minLength: 1, maxLength: 1 });
const codificar = (texto: string): readonly number[] => [...new TextEncoder().encode(texto)];
/** Lo que enseña un programa de verdad con esos bytes. */
const leerlos = (bytes: readonly number[]): string => new TextDecoder().decode(Uint8Array.from(bytes));

describe('el reparto de los bits', () => {
  it('no deja defectos en los datos de la lámina', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('escribe los mismos bytes que el codificador del navegador', () => {
    fc.assert(
      fc.property(caracter, (uno) => {
        expect(bytesDe(deCaracter(uno))).toEqual(codificar(uno));
      }),
    );
  });

  it('no pone dos bits en el mismo hueco', () => {
    for (const uno of ['A', 'ñ', '€', '😀']) {
      const sitios = reparto(deCaracter(uno)).map(({ byte, casilla }) => `${byte}.${casilla}`);
      expect(new Set(sitios).size).toBe(sitios.length);
    }
  });

  it('escribe la forma larga del punto y la da por mala', () => {
    const largo = conBytes(0x2e, 2);
    expect(bytesDe(largo)).toEqual([0xc0, 0xae]);
    expect(esValido(largo)).toBe(false);
  });

  it('tampoco admite los números que se reservó UTF-16 ni los que se pasan de U+10FFFF', () => {
    expect(esValido({ codigo: 0xd800, bytes: 3 })).toBe(false);
    expect(esValido({ codigo: 0xe000, bytes: 3 })).toBe(true);
    expect(esValido({ codigo: 0x11_0000, bytes: 4 })).toBe(false);
  });
});

describe('lo que se cuenta de cada pieza', () => {
  /** Los ceros que hay que poner delante, y cuántos de ellos no caben en el primer byte. */
  const ceros = (uno: string) => {
    const deRelleno = reparto(deCaracter(uno)).filter(({ sobra }) => sobra);
    return [deRelleno.length, deRelleno.filter(({ byte }) => byte > 0).length];
  };

  it('«El niño pequeño» son quince caracteres y diecisiete bytes', () => {
    const texto = 'El niño pequeño';
    expect([Array.from(texto).length, codificar(texto).length]).toEqual([15, 17]);
  });

  it('la «A» no lleva ceros delante, la «ñ» tres, el «€» dos y la cara cuatro', () => {
    expect(['A', 'ñ', '€', '😀'].map(ceros)).toEqual([
      [0, 0],
      [3, 0],
      [2, 0],
      [4, 1],
    ]);
  });

  it('nunca hacen falta más de cuatro ceros, y solo con cuatro bytes hay uno que no cabe en el primero', () => {
    fc.assert(
      fc.property(caracter, (uno) => {
        const [todos = 0, enLosDeDetras = 0] = ceros(uno);
        const { bytes } = deCaracter(uno);
        if (bytes === 1) return;
        expect(todos).toBeLessThanOrEqual(bytes === 2 ? 3 : 4);
        expect(enLosDeDetras).toBeLessThanOrEqual(bytes === 4 ? 1 : 0);
      }),
    );
  });

  it('hay trece bytes que no salen nunca, y con `c3` empiezan los 64 que van del 192 al 255', () => {
    const salen = new Set<number>();
    const conC3: number[] = [];
    // De 2048 en 2048: justo los que se reservó UTF-16 hacen un trozo entero, que se salta.
    for (let desde = 0; desde <= 0x10_ffff; desde += 0x800) {
      if (desde === 0xd800) continue;
      const trozo = Array.from({ length: 0x800 }, (_, i) => desde + i);
      for (const byte of codificar(String.fromCodePoint(...trozo))) salen.add(byte);
      if (desde === 0)
        conC3.push(...trozo.filter((uno) => bytesDe(deCaracter(String.fromCodePoint(uno)))[0] === 0xc3));
    }
    const nunca = Array.from({ length: 256 }, (_, byte) => byte).filter((byte) => !salen.has(byte));
    expect(nunca).toEqual([0xc0, 0xc1, ...Array.from({ length: 11 }, (_, i) => 0xf5 + i)]);
    expect([conC3.length, conC3[0], conC3.at(-1)]).toEqual([64, 192, 255]);
  });

  it('ordenar los bytes es ordenar los números', () => {
    const comparar = (uno: readonly number[], otro: readonly number[]): number => {
      const donde = uno.findIndex((byte, i) => byte !== otro[i]);
      return donde === -1 ? 0 : Math.sign((uno[donde] ?? 0) - (otro[donde] ?? 0));
    };
    fc.assert(
      fc.property(caracter, caracter, (uno, otro) => {
        const porNumero = Math.sign(deCaracter(uno).codigo - deCaracter(otro).codigo);
        expect(comparar(codificar(uno), codificar(otro))).toBe(porNumero);
      }),
    );
  });
});

/** Lo que está impreso en un sólido, seguido. */
const escrito = (estado: EstadoDelReparto, id: string): string => {
  const uno = montaje(estado).solidos.find((solido) => solido.id === id);
  return uno !== undefined && 'impresos' in uno
    ? (uno.impresos ?? []).map(({ texto }) => texto).join('')
    : '';
};
const valores = (estado: EstadoDelReparto): string =>
  Array.from({ length: estado.bytes }, (_, byte) => escrito(estado, `valor-${byte}`)).join(' ');
const alAcabar = (caso: keyof typeof PASOS): EstadoDelReparto => estadoDelPaso(caso, PASOS[caso].length - 1);

describe('lo que ocurre en cada caso', () => {
  it('hay un estado por cada paso, y no se inventa ninguno', () => {
    expect(Object.keys(PASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
    for (const { id, pasos } of lamina.recorridos)
      for (const paso of pasos.keys()) expect(() => estadoDelPaso(id, paso)).not.toThrow();
    expect(() => estadoDelPaso('una-enie', 10)).toThrow('El montaje no conoce el paso 11');
    expect(() => estadoDelPaso('otro', 0)).toThrow('El montaje no conoce el recorrido «otro»');
  });

  it('al guardar una eñe, cada byte se escribe cuando el texto lo dice', () => {
    expect(PASOS['una-enie'].map(valores)).toEqual([
      ...Array.from({ length: 4 }, () => ' '),
      ...Array.from({ length: 3 }, () => '·· ··'),
      '·· b1',
      'c3 b1',
      'c3 b1',
    ]);
    expect(PASOS['una-enie'].map((uno) => escrito(uno, 'punto'))).toEqual([
      'U+····',
      ...Array.from({ length: 9 }, () => 'U+00F1'),
    ]);
  });

  it('al leer un euro, el número va creciendo y no se sabe cuál es hasta el final', () => {
    expect(PASOS['de-vuelta'].map(valores)).toEqual([
      'e2  ',
      ...Array.from({ length: 2 }, () => 'e2 ·· ··'),
      ...Array.from({ length: 2 }, () => 'e2 82 ··'),
      ...Array.from({ length: 4 }, () => 'e2 82 ac'),
    ]);
    const numeros = ['U+····', '2', '130', '8364', 'U+20AC'];
    expect([...new Set(PASOS['de-vuelta'].map((uno) => escrito(uno, 'punto')))]).toEqual(numeros);
    expect(PASOS['de-vuelta'].map((uno) => escrito(uno, 'caracter')).join('|')).toBe('||||||||€');
  });

  it('en cada tamaño, el último llena los huecos y el siguiente ya pide otro byte', () => {
    expect(PASOS['el-ultimo-que-cabe'].map(valores)).toEqual([
      '7f',
      'c2 80',
      'df bf',
      'e0 a0 80',
      'ef bf bf',
      'f0 90 80 80',
      'f4 8f bf bf',
    ]);
  });

  it('donde no se puede leer salen tantos «�» como pone un programa de verdad', () => {
    expect(alAcabar('falta-el-ultimo').letra).toBe(leerlos([0xe2, 0x82]));
    expect(alAcabar('demasiado-largo').letra).toBe(leerlos([0xc0, 0xae]));
    expect(estadoDelPaso('caben-y-no-valen', 1).letra).toBe(leerlos([0xed, 0xa0, 0x80]));
    expect(alAcabar('caben-y-no-valen').letra).toBe(leerlos([0xf4, 0x90, 0x80, 0x80]));
    // «año» en Latin-1, donde el byte de cada letra es su número.
    expect(alAcabar('anio-en-latin-1').letra).toBe(
      leerlos(Array.from('año', (letra) => deCaracter(letra).codigo)),
    );
  });

  it('una eñe partida entre dos lecturas son dos «�», y una eñe si se guarda lo que sobraba', () => {
    const [principio = 0, continuacion = 0] = codificar('ñ');
    const seguido = new TextDecoder();
    const guardando =
      seguido.decode(Uint8Array.of(principio), { stream: true }) +
      seguido.decode(Uint8Array.of(continuacion));
    expect(PASOS['partida-en-dos'].map(({ letra }) => letra)).toEqual([
      '',
      leerlos([principio]),
      leerlos([principio]) + leerlos([continuacion]),
      '',
      guardando,
    ]);
    expect(guardando).toBe('ñ');
  });

  it('la eñe leída con otra tabla son las letras 195 y 177, y si se guardan ocupan cuatro bytes', () => {
    const deLatin1 = new TextDecoder('latin1').decode(Uint8Array.from(codificar('ñ')));
    const pasos = PASOS['enie-en-latin-1'];
    expect(estadoDelPaso('enie-en-latin-1', 3).letra).toBe(deLatin1);
    expect(pasos.map((uno) => escrito(uno, 'punto'))).toEqual([
      'U+····',
      'U+····',
      '195',
      '177',
      'U+00C3',
      'U+00B1',
    ]);
    expect(pasos.slice(4).flatMap(bytesDe)).toEqual(codificar(deLatin1));
  });

  it('si se pierden tres bytes de «€…», lo que queda es otro signo sin ningún error', () => {
    const bytes = codificar('€…');
    expect(alAcabar('se-pierden-tres').letra).toBe(leerlos([...bytes.slice(0, 2), ...bytes.slice(5)]));
  });

  it('las dos é se ven iguales y no ocupan lo mismo', () => {
    const [deUnaPieza, soloLaE, elAcento] = PASOS['dos-es'].map(bytesDe);
    expect(deUnaPieza).toEqual(codificar('\u00E9'));
    expect([...(soloLaE ?? []), ...(elAcento ?? [])]).toEqual(codificar('e\u0301'));
    expect(escrito(alAcabar('dos-es'), 'caracter')).toBe('\u00E9\u00E9');
  });
});

describe('el montaje del reparto', () => {
  const enie = deCaracter('ñ');

  it('tiene al menos un sólido de cada pieza y ninguno de otra', () => {
    const montadas = new Set(montaje(enie).solidos.flatMap(({ pieza }) => pieza ?? []));
    expect([...montadas].toSorted()).toEqual(lamina.piezas.map(({ id }) => id).toSorted());
  });

  it('lleva cada bit a su hueco sin cambiarlo por otro', () => {
    const nombres = (estado: EstadoDelReparto) => montaje(estado).solidos.map(({ id }) => id);
    expect(nombres(repartido(enie))).toEqual(nombres(enie));
    expect(new Set(nombres(enie)).size).toBe(nombres(enie).length);
  });

  it('escribe en la tira los bits que ya han bajado, y ninguno que siga ahí debajo de su tarjeta', () => {
    expect(escrito(enie, 'tira')).toBe('');
    expect(escrito(repartido(enie, 1), 'tira')).toBe('110001');
    expect(escrito(repartido(enie), 'tira')).toBe('00011110001');
  });

  it('esconde la cara dentro de la mesa hasta que se sabe que es ella', () => {
    const alturas = (paso: number) =>
      montaje(estadoDelPaso('caer-en-medio', paso)).solidos.flatMap((uno) =>
        uno.forma === 'cilindro' ? [uno.en[1] + uno.mide[1]] : [],
      );
    const mesa = montaje(enie).solidos.find(({ id }) => id === 'mesa');
    const tablero = mesa?.forma === 'caja' ? mesa.mide[1] : Number.NaN;
    expect(Math.max(...alturas(0))).toBeLessThanOrEqual(tablero);
    expect(Math.min(...alturas(4))).toBeGreaterThan(tablero);
  });

  it('con un byte no habla de grupos, porque no hay nada que repartir', () => {
    const piezas = montaje(deCaracter('A')).solidos.map(({ pieza }) => pieza);
    expect(piezas).not.toContain('los-de-arriba');
    expect(piezas).not.toContain('grupo-de-seis');
  });

  /** Los sólidos que se salen de un marco de 4 a 3, con las piezas juntas o separadas. */
  function fuera({ pose, solidos }: Montaje, separadas: 0 | 1): readonly string[] {
    // Al levantarse del papel, el motor se acerca un 5 %.
    const camara = camaraDe({ ...pose, distancia: pose.distancia * 0.95 }, { ancho: 4, alto: 3 });
    return solidos.flatMap((uno) => {
      if (uno.forma !== 'caja') return [];
      const [x, y, z] = uno.en;
      const [ax, ay, az] = uno.aparte ?? [0, 0, 0];
      const [ancho, alto, fondo] = uno.mide;
      const ultima = x + ((uno.copias?.cuantas[0] ?? 1) - 1) * (uno.copias?.paso[0] ?? 0);
      const esquinas = [x - ancho / 2, ultima + ancho / 2].flatMap((a) =>
        [y, y + alto].flatMap((b) =>
          [z - fondo / 2, z + fondo / 2].map((c): V3 => [
            a + ax * separadas,
            b + ay * separadas,
            c + az * separadas,
          ]),
        ),
      );
      const seSale = esquinas.some((esquina) => {
        const { x: px, y: py } = proyectar(camara, esquina);
        return Math.min(px, py) < 0 || Math.max(px, py) > 1;
      });
      return seSale ? [uno.id] : [];
    });
  }

  it('cabe entero en el marco en todos los pasos, junto y separado', () => {
    for (const { id, pasos } of lamina.recorridos)
      for (const paso of pasos.keys())
        for (const separadas of [0, 1] as const)
          expect([id, paso, fuera(montaje(estadoDelPaso(id, paso)), separadas)]).toEqual([id, paso, []]);
  });
});
