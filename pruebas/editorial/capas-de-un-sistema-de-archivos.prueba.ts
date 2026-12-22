import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-capas-de-un-sistema-de-archivos/lamina.ts';
import {
  AL_LLAMAR,
  montaje,
  PAGINA_DE_EXT4,
  PAGINAS_DE_TMPFS,
  paradaDe,
  PASOS,
} from '#contenido/laminas/lam-capas-de-un-sistema-de-archivos/montaje.ts';
import type { EstadoDeLasCapas } from '#contenido/laminas/lam-capas-de-un-sistema-de-archivos/montaje.ts';
import { camaraDe, PROPORCION, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const TODOS = Object.values(PASOS).flat();

function solido(estado: EstadoDeLasCapas, id: string): Solido {
  const encontrado = montaje(estado).solidos.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`no hay ${id}`);
  return encontrado;
}
/** Lo que se apoya entero en una capa: las bandejas y la caja del disco. */
const esBandeja = (uno: Solido): uno is Extract<Solido, { forma: 'caja' | 'cilindro' | 'esfera' }> =>
  uno.forma === 'caja' && (uno.id.startsWith('bandeja-') || uno.id === 'caja-del-disco');
const encendidas = (estado: EstadoDeLasCapas): readonly number[] =>
  [...(solido(estado, 'paginas').copias?.luces ?? [])].flatMap((luz, i) => (luz > 0 ? [i] : []));

describe('los pasos', () => {
  it('son los de los recorridos de la lámina', () => {
    for (const { id, pasos } of lamina.recorridos)
      expect(PASOS[id]?.map(({ en }) => en)).toEqual(pasos.map(({ pieza }) => pieza));
  });

  it('el pedido sale vacío y acaba con los bytes en los tres', () => {
    for (const pasos of Object.values(PASOS)) {
      expect(pasos[0]?.conBytes).toBe(false);
      expect(pasos.at(-1)?.conBytes).toBe(true);
    }
  });

  it('la página se llena cuando el disco ha contestado, y no antes', () => {
    expect(PASOS['del-disco']?.map(({ enMemoria }) => enMemoria)).toEqual([
      ...Array.from({ length: 7 }, () => false),
      true,
    ]);
  });

  it('leer /proc no pasa por la caché ni por el disco', () => {
    const sitios = PASOS['de-proc']?.map(({ en }) => en) ?? [];
    expect(sitios).not.toContain('cache');
    expect(sitios).not.toContain('aparato');
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(AL_LLAMAR).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todos los pasos, sin repetir nombres', () => {
    const nombres = montaje(AL_LLAMAR).solidos.map(({ id }) => id);
    expect(new Set(nombres).size).toBe(nombres.length);
    for (const estado of TODOS) expect(montaje(estado).solidos.map(({ id }) => id)).toEqual(nombres);
  });

  it('el pedido se posa en la pieza por la que va, y se aparta con ella', () => {
    for (const estado of TODOS) {
      const pedido = solido(estado, 'pedido');
      expect(pedido).toMatchObject({ pieza: estado.en, en: paradaDe(estado.en) });
      const compañero = montaje(estado).solidos.find(
        ({ id, pieza }) => id !== 'pedido' && pieza === estado.en,
      );
      expect(pedido.aparte).toEqual(compañero?.aparte);
    }
  });

  it('las capas se apartan hacia arriba por orden, del disco al proceso', () => {
    const sube = (id: string): number => solido(AL_LLAMAR, id).aparte?.[1] ?? 0;
    const alturas = [
      'caja-del-disco',
      'bandeja-bloques',
      'bandeja-cache',
      'bandeja-concretos',
      'ficha-concretos/ext4',
    ]
      .concat(['bandeja-comun', 'ficha-comun/tabla', 'bandeja-proceso', 'casilla-3'])
      .map(sube);
    expect(alturas[0]).toBe(0);
    for (const [i, altura] of alturas.entries())
      if (i > 0) expect(altura).toBeGreaterThan(alturas[i - 1] ?? 0);
  });

  it('en la memoria están siempre las páginas de tmpfs, y la de ext4 solo cuando se ha leído', () => {
    expect(encendidas(AL_LLAMAR)).toEqual(PAGINAS_DE_TMPFS);
    expect(encendidas({ ...AL_LLAMAR, enMemoria: true })).toEqual([PAGINA_DE_EXT4, ...PAGINAS_DE_TMPFS]);
  });

  it('el brazo gira sobre su eje y lee donde se posa el pedido', () => {
    const punta = (estado: EstadoDeLasCapas): readonly [number, number] => {
      const { en, giro } = solido(estado, 'brazo');
      const grados = ((giro?.[1] ?? 0) * Math.PI) / 180;
      return [en[0] - (Math.cos(grados) * 6.5) / 2, en[2] + (Math.sin(grados) * 6.5) / 2];
    };
    const [x, z] = punta({ ...AL_LLAMAR, en: 'aparato' });
    const [xPedido, , zPedido] = paradaDe('aparato');
    expect(x).toBeCloseTo(xPedido, 1);
    expect(z).toBeCloseTo(zPedido, 1);
    // Aparcado, queda fuera del plato, que tiene 3,4 de radio.
    const [xFuera, zFuera] = punta(AL_LLAMAR);
    expect(Math.hypot(xFuera + 2.5, zFuera)).toBeGreaterThan(3.4);
  });

  it('cabe entero en el cuadro, cerrado y abierto', () => {
    const { pose, solidos } = montaje(AL_LLAMAR);
    const camara = camaraDe(pose, { ancho: PROPORCION, alto: 1 });
    for (const abierto of [0, 1])
      for (const { id, en, mide, aparte = [0, 0, 0] } of solidos.filter(esBandeja))
        for (const lado of [-0.5, 0.5])
          for (const fondo of [-0.5, 0.5]) {
            const { x, y } = proyectar(camara, [
              en[0] + aparte[0] * abierto + mide[0] * lado,
              en[1] + aparte[1] * abierto,
              en[2] + aparte[2] * abierto + mide[2] * fondo,
            ]);
            expect(Math.min(x, y, 1 - x, 1 - y), id).toBeGreaterThan(0);
          }
  });
});
