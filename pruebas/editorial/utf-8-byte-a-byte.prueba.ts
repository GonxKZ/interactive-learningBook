import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-utf-8-byte-a-byte/lamina.ts';
import {
  bytesDe,
  conBytes,
  deCaracter,
  estadoDelPaso,
  esValido,
  montaje,
  PASOS,
  repartido,
  reparto,
} from '#contenido/laminas/lam-utf-8-byte-a-byte/montaje.ts';
import type { EstadoDelReparto } from '#contenido/laminas/lam-utf-8-byte-a-byte/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, V3 } from '#dominio/montaje/montaje.ts';

/** Cualquier carácter de verdad. `grapheme` no vale: daría varios puntos de código juntos. */
const caracter = fc.string({ unit: 'binary', minLength: 1, maxLength: 1 });

describe('el reparto de los bits', () => {
  it('no deja defectos en los datos de la lámina', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('escribe los mismos bytes que el codificador del navegador', () => {
    fc.assert(
      fc.property(caracter, (uno) => {
        expect(bytesDe(deCaracter(uno))).toEqual([...new TextEncoder().encode(uno)]);
      }),
    );
  });

  it('no pone dos bits en el mismo hueco', () => {
    for (const uno of ['A', 'ñ', '€', '😀']) {
      const sitios = reparto(deCaracter(uno)).map(({ byte, casilla }) => `${byte}.${casilla}`);
      expect(new Set(sitios).size).toBe(sitios.length);
    }
  });

  it('dice cuántos ceros ha habido que poner delante', () => {
    const ceros = (uno: string) => reparto(deCaracter(uno)).filter(({ sobra }) => sobra).length;
    expect(['A', 'ñ', '€', '😀'].map(ceros)).toEqual([0, 3, 2, 4]);
  });

  it('escribe la forma larga del punto y la da por mala', () => {
    const largo = conBytes(0x2e, 2);
    expect(bytesDe(largo)).toEqual([0xc0, 0xae]);
    expect(esValido(largo)).toBe(false);
    expect(() => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytesDe(largo)))).toThrow();
  });

  it('tampoco admite los números que se reservó UTF-16 ni los que se pasan de U+10FFFF', () => {
    expect(esValido({ codigo: 0xd800, bytes: 3 })).toBe(false);
    expect(esValido({ codigo: 0xe000, bytes: 3 })).toBe(true);
    expect(esValido({ codigo: 0x11_0000, bytes: 4 })).toBe(false);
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

  /** Lo que está impreso en un sólido, seguido. */
  const escrito = (estado: EstadoDelReparto, id: string) => {
    const uno = montaje(estado).solidos.find((solido) => solido.id === id);
    return uno !== undefined && 'impresos' in uno
      ? (uno.impresos ?? []).map(({ texto }) => texto).join('')
      : '';
  };
  const valores = (estado: EstadoDelReparto) =>
    Array.from({ length: estado.bytes }, (_, byte) => escrito(estado, `valor-${byte}`)).join(' ');

  it('reparte la eñe en dos viajes, y cada byte se escribe cuando el texto lo dice', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'una-enie')?.pasos ?? [];
    expect(pasos.map((_, paso) => valores(estadoDelPaso('una-enie', paso)))).toEqual([
      ...Array.from({ length: 6 }, () => '·· ··'),
      '·· b1',
      '·· b1',
      'c3 b1',
      'c3 b1',
    ]);
  });

  it('al leer no se sabe qué carácter es hasta que lo dice el texto', () => {
    const estados = Array.from({ length: 8 }, (_, paso) => estadoDelPaso('de-vuelta', paso));
    expect(new Set(estados.map(valores))).toEqual(new Set(['e2 82 ac']));
    expect(estados.map((uno) => escrito(uno, 'punto'))).toEqual([
      ...Array.from({ length: 6 }, () => 'U+····'),
      'U+20AC',
      'U+20AC',
    ]);
    expect(estados.map((uno) => escrito(uno, 'caracter')).join('|')).toBe('|||||||€');
    expect(escrito(estadoDelPaso('de-vuelta', 4), 'tira')).toBe('·'.repeat(16));
  });

  it('no imprime en la tira un número que está debajo de su tarjeta', () => {
    expect(escrito(enie, 'tira')).toBe('');
    expect(escrito({ ...enie, llenos: 1 }, 'tira')).toBe('110001');
    expect(escrito(repartido(enie), 'tira')).toBe('00011110001');
  });

  it('en un recorrido enciende el byte del que habla el texto', () => {
    const encendidos = (estado: EstadoDelReparto) =>
      montaje(estado).solidos.flatMap(({ id, luz }) => (id.startsWith('valor-') && luz === 1 ? [id] : []));
    for (const paso of [0, 1, 2, 3]) {
      const texto = lamina.recorridos.find(({ id }) => id === 'caer-en-medio')?.pasos[paso]?.texto ?? '';
      const estado = estadoDelPaso('caer-en-medio', paso);
      const [uno, ...mas] = encendidos(estado);
      expect(mas).toEqual([]);
      // El segundo paso sigue hablando del byte del primero, y no lo repite.
      if (paso !== 1) expect(texto).toContain(`\`${escrito(estado, uno ?? '')}\``);
    }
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

  it('dibuja el rombo si el número no es de ningún carácter', () => {
    for (const codigo of [0xd800, 0xdfff, 0x11_0000])
      expect(escrito(conBytes(codigo, 4), 'caracter')).toBe('\uFFFD');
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

  it('cabe entero en el marco con uno, dos, tres y cuatro bytes', () => {
    for (const uno of ['A', 'ñ', '€', '😀'])
      for (const estado of [deCaracter(uno), repartido(deCaracter(uno))])
        for (const separadas of [0, 1] as const) expect(fuera(montaje(estado), separadas)).toEqual([]);
  });

  it('tiene un estado por cada paso de sus recorridos, y en todos cambia algo', () => {
    expect(Object.keys(PASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
    for (const { id, pasos } of lamina.recorridos) {
      expect([id, PASOS[id]?.length]).toEqual([id, pasos.length]);
      const dibujos = pasos.map((_, paso) => JSON.stringify(montaje(estadoDelPaso(id, paso))));
      expect(new Set(dibujos).size, id).toBeGreaterThan(1);
    }
    expect(() => estadoDelPaso('una-enie', 10)).toThrow('No hay un paso 11');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });
});
