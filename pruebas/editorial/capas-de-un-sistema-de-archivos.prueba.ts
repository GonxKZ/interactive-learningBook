import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-capas-de-un-sistema-de-archivos/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  PAGINA_DE_EXT4,
  PAGINAS_DE_TMPFS,
  paradaDe,
  PASOS,
  REPOSO,
} from '#contenido/laminas/lam-capas-de-un-sistema-de-archivos/montaje.ts';
import type { EstadoDeLasCapas } from '#contenido/laminas/lam-capas-de-un-sistema-de-archivos/montaje.ts';
import { camaraDe, PROPORCION, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const TODOS = Object.values(PASOS).flat();

function solido(estado: EstadoDeLasCapas, id: string): Solido {
  const encontrado = montaje(estado).solidos.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`no hay ${id}`);
  return encontrado;
}
const cajaSinGirar = (uno: Solido): V3 => {
  if (uno.forma !== 'caja' && uno.forma !== 'cilindro' && uno.forma !== 'esfera') throw new Error(uno.id);
  return uno.mide;
};
/** Las dos esquinas de un sólido sin girar. */
const cajaDe = (uno: Solido): { readonly bajo: V3; readonly alto: V3 } => {
  const [ancho, alto, fondo] = cajaSinGirar(uno);
  const [x, y, z] = uno.en;
  return { bajo: [x - ancho / 2, y, z - fondo / 2], alto: [x + ancho / 2, y + alto, z + fondo / 2] };
};
const seCruzan = (una: ReturnType<typeof cajaDe>, otra: ReturnType<typeof cajaDe>, eje: 0 | 2): boolean =>
  una.bajo[eje] < otra.alto[eje] && otra.bajo[eje] < una.alto[eje];

/** Lo que se apoya entero en una capa: las bandejas y la caja del disco. */
const esBandeja = (uno: Solido): uno is Extract<Solido, { forma: 'caja' | 'cilindro' | 'esfera' }> =>
  uno.forma === 'caja' && (uno.id.startsWith('bandeja-') || uno.id === 'caja-del-disco');
const encendidas = (estado: EstadoDeLasCapas): readonly number[] =>
  [...(solido(estado, 'paginas').copias?.luces ?? [])].flatMap((luz, i) => (luz > 0 ? [i] : []));

describe('los pasos', () => {
  it('son los de los recorridos de la lámina', () => {
    for (const { id, pasos } of lamina.recorridos)
      expect(pasos.map((_, paso) => estadoDelPaso(id, paso).en)).toEqual(pasos.map(({ pieza }) => pieza));
  });

  it('el pedido sale vacío y acaba con los bytes en los tres', () => {
    for (const pasos of Object.values(PASOS)) {
      expect(pasos[0]?.conBytes).toBe(false);
      expect(pasos.at(-1)).toMatchObject({ en: 'proceso/descriptor', conBytes: true });
    }
  });

  it('la página se llena cuando el disco ha contestado, y no antes', () => {
    expect(PASOS['del-disco'].map(({ enMemoria }) => enMemoria)).toEqual([
      ...Array.from({ length: 7 }, () => false),
      true,
      true,
    ]);
  });

  it('leer /proc no pasa por la caché ni por el disco', () => {
    const sitios = PASOS['de-proc'].map(({ en }) => en);
    expect(sitios).not.toContain('cache');
    expect(sitios).not.toContain('aparato');
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(REPOSO).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todos los pasos, sin repetir nombres', () => {
    const nombres = montaje(REPOSO).solidos.map(({ id }) => id);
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
    const sube = (id: string): number => solido(REPOSO, id).aparte?.[1] ?? 0;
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

  it('en la memoria se enciende lo que hay guardado del archivo que se lee, y nada más', () => {
    expect(encendidas(REPOSO)).toEqual([]);
    expect(encendidas({ ...REPOSO, enMemoria: true })).toEqual([PAGINA_DE_EXT4]);
    expect(encendidas({ ...REPOSO, archivo: 'proc', enMemoria: true })).toEqual([]);
    expect(encendidas({ ...REPOSO, archivo: 'tmpfs' })).toEqual(PAGINAS_DE_TMPFS);
  });

  it('el pedido baja apagado y de papel, y vuelve encendido', () => {
    expect(solido(REPOSO, 'pedido')).toMatchObject({ material: 'papel', luz: 0 });
    expect(solido({ ...REPOSO, conBytes: true }, 'pedido')).toMatchObject({ material: 'dato', luz: 1 });
  });

  it('cerrada, el pedido queda a la vista: no tiene ninguna bandeja encima', () => {
    for (const estado of TODOS) {
      const pedido = cajaDe(solido(estado, 'pedido'));
      for (const bandeja of montaje(estado).solidos.filter(esBandeja).map(cajaDe)) {
        const encima = seCruzan(pedido, bandeja, 0) && seCruzan(pedido, bandeja, 2);
        if (encima) expect(bandeja.alto[1]).toBeLessThanOrEqual(pedido.bajo[1] + 1e-9);
      }
    }
  });

  it('el brazo lee donde se posa el pedido, y aparcado queda fuera del plato', () => {
    const punta = (estado: EstadoDeLasCapas): V3 => {
      const { en, giro } = solido(estado, 'brazo');
      const [medio] = [cajaSinGirar(solido(estado, 'brazo'))[0] / 2];
      const grados = ((giro?.[1] ?? 0) * Math.PI) / 180;
      return [en[0] - Math.cos(grados) * medio, en[1], en[2] + Math.sin(grados) * medio];
    };
    const [x, , z] = punta({ ...REPOSO, en: 'aparato' });
    const [xPedido, , zPedido] = paradaDe('aparato');
    expect(x).toBeCloseTo(xPedido, 6);
    expect(z).toBeCloseTo(zPedido, 6);
    const plato = solido(REPOSO, 'plato');
    const radio = cajaSinGirar(plato)[0] / 2;
    const hasta = ([suX, , suZ]: V3): number => Math.hypot(suX - plato.en[0], suZ - plato.en[2]);
    expect(hasta([xPedido, 0, zPedido])).toBeLessThan(radio);
    expect(hasta(punta(REPOSO))).toBeGreaterThan(radio);
  });

  it('cabe entero en el cuadro, cerrado y abierto', () => {
    const { pose, solidos } = montaje(REPOSO);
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
            // Con aire: en una pantalla estrecha se nota que algo roza el borde.
            expect(Math.min(x, y, 1 - x, 1 - y), id).toBeGreaterThan(0.03);
          }
  });
});
