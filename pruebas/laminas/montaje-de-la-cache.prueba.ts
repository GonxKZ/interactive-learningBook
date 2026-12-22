import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/lamina.ts';
import {
  CONJUNTOS,
  estadoDelPaso,
  GUIONES,
  montaje,
  PASOS,
  REPOSO,
  sitioDelByte,
  VIAS,
} from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import { apartado, turnosDe } from '#dominio/montaje/despiece.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { encimadas, letrasQueSeSalen, piezasDibujadas } from './solidos.ts';

const estados: readonly { readonly donde: string; readonly estado: Estado }[] = Object.entries(PASOS).flatMap(
  ([recorrido, pasos]) =>
    pasos.map((estado, paso) => ({ donde: `${recorrido}, paso ${String(paso + 1)}`, estado })),
);

const cuantos = ({ copias }: Solido): number => (copias?.cuantas ?? [1]).reduce((a, b) => a * b, 1);

/** Los puntos que más se alejan del centro de un sólido, contando sus copias. */
function extremos(solido: Solido): readonly V3[] {
  if ('hasta' in solido) return [solido.en, solido.hasta];
  if (solido.forma !== 'caja') return [solido.en];
  const { en, mide, copias } = solido;
  const [nx, ny, nz] = copias?.cuantas ?? [1, 1, 1];
  const [px, py, pz] = copias?.paso ?? [0, 0, 0];
  const equis = [en[0] - mide[0] / 2, en[0] + mide[0] / 2 + (nx - 1) * px];
  const alturas = [en[1], en[1] + mide[1] + (ny - 1) * py];
  const fondos = [en[2] - mide[2] / 2, en[2] + mide[2] / 2 + (nz - 1) * pz];
  return equis.flatMap((x) => alturas.flatMap((y) => fondos.map((z): V3 => [x, y, z])));
}

describe('el montaje de la caché asociativa', () => {
  it.each(estados)('$donde: dibuja todas las piezas y ninguna otra', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect([...piezasDibujadas(solidos)].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it.each(estados)('$donde: no mete un sólido dentro de otro ni deja letras fuera', ({ estado }) => {
    const { solidos } = montaje(estado);
    expect(encimadas(solidos)).toEqual([]);
    expect(letrasQueSeSalen(solidos)).toEqual([]);
  });

  it('hay un estado por cada paso que cuenta la lámina', () => {
    expect(Object.fromEntries(Object.entries(PASOS).map(([id, pasos]) => [id, pasos.length]))).toEqual(
      Object.fromEntries(lamina.recorridos.map(({ id, pasos }) => [id, pasos.length])),
    );
  });

  // Contar algo es verlo ocurrir: el contrato pide que cambie algo en cada recorrido, y aquí, en cada paso.
  it('en todos los pasos cambia algo que se ve', () => {
    const quietos = Object.entries(PASOS).flatMap(([recorrido, pasos]) => {
      const dibujos = [REPOSO, ...pasos].map((estado) => JSON.stringify(montaje(estado).solidos));
      return pasos.flatMap((_, paso) =>
        dibujos[paso] === dibujos[paso + 1] ? [`${recorrido}, paso ${String(paso + 1)}`] : [],
      );
    });
    expect(quietos).toEqual([]);
  });

  it('un paso de más es un error, y un recorrido que no existe, también', () => {
    for (const [recorrido, pasos] of Object.entries(PASOS)) {
      expect(pasos.map((_, paso) => estadoDelPaso(recorrido, paso))).toEqual(pasos);
      expect(() => estadoDelPaso(recorrido, pasos.length)).toThrow('no conoce el paso');
    }
    expect(() => estadoDelPaso('otro', 0)).toThrow('no conoce el recorrido');
  });

  it.each(estados)('$donde: están los 64 conjuntos de ocho vías, con el abierto', ({ estado }) => {
    const { solidos } = montaje(estado);
    const cerradas = (cual: string): number =>
      solidos.filter(({ id }) => id.startsWith(`cerradas/${cual}/`)).reduce((n, s) => n + cuantos(s), 0);
    const abiertas = (pieza: string): number => solidos.filter((s) => s.pieza === pieza).length;
    expect(cerradas('datos') + abiertas('via')).toBe(CONJUNTOS * VIAS);
    expect(cerradas('etiquetas') + abiertas('entrada')).toBe(CONJUNTOS * VIAS);
  });

  it.each(estados)('$donde: los conjuntos vacíos no tienen tarjeta', ({ estado }) => {
    const demas = montaje(estado).solidos.filter(({ id }) => id.startsWith('cerradas/'));
    const { llena } = GUIONES[estado.historia];
    expect(new Set(demas.map(({ material }) => material))).toEqual(new Set([llena ? 'papel' : 'carton']));
    const abierta = montaje(estado).solidos.find(({ id }) => id === 'via/0');
    const alto = (uno: Solido | undefined): number => (uno?.forma === 'caja' ? uno.mide[1] : NaN);
    for (const una of demas) expect(alto(una) / alto(abierta)).toBeCloseTo(llena ? 1 : 0.2);
  });

  // Al levantarse del papel, el motor se acerca un 5 %.
  it.each(estados)('$donde: cabe en un marco de 4:3, armada y desmontada', ({ estado }) => {
    const { pose, solidos } = montaje(estado);
    const turnos = turnosDe(solidos);
    const camara = camaraDe({ ...pose, distancia: pose.distancia * 0.95 }, { ancho: 4, alto: 3 });
    const fuera = [0, 1].flatMap((despiece) =>
      solidos.flatMap((uno) => {
        const cuanto = apartado(despiece, turnos.indexOf(uno.turno ?? 0), turnos.length);
        const [ax, ay, az] = uno.aparte ?? [0, 0, 0];
        const seSale = extremos(uno).some(([x, y, z]) => {
          const enElMarco = proyectar(camara, [x + ax * cuanto, y + ay * cuanto, z + az * cuanto]);
          return Math.min(enElMarco.x, enElMarco.y) < 0 || Math.max(enElMarco.x, enElMarco.y) > 1;
        });
        return seSale ? [`${uno.id}, con despiece ${String(despiece)}`] : [];
      }),
    );
    expect(fuera).toEqual([]);
  });

  it.each(estados)('$donde: cada línea tiene 64 bytes, y son cuatro los que se piden', ({ estado }) => {
    const { solidos } = montaje(estado);
    const lineas = solidos.filter(({ pieza }) => pieza === 'linea');
    expect(new Set(lineas.map(cuantos))).toEqual(new Set([64]));
    expect(solidos.filter(({ pieza }) => pieza === 'byte')).toHaveLength(4);
  });

  it('la dirección pedida cae en el conjunto que se abre', () => {
    for (const { conjunto, pedida, primerByte } of Object.values(GUIONES)) {
      expect(Number.parseInt(pedida.indice, 2)).toBe(conjunto);
      expect(Number.parseInt(pedida.desplazamiento, 2)).toBe(primerByte);
    }
    const { etiqueta, indice, desplazamiento } = GUIONES.acierto.pedida;
    expect(
      (Number.parseInt(etiqueta) << 12) |
        (Number.parseInt(indice, 2) << 6) |
        Number.parseInt(desplazamiento, 2),
    ).toBe(0x7ffd3fc4);
  });

  it('la etiqueta pedida solo está guardada cuando es un acierto', () => {
    for (const { acierta, etiquetas, pedida, via } of Object.values(GUIONES)) {
      expect(etiquetas).toHaveLength(VIAS);
      expect(etiquetas.indexOf(pedida.etiqueta)).toBe(acierta ? via : -1);
    }
  });

  it('la línea que se tira está limpia, como dice la lámina', () => {
    expect(GUIONES.fallo.sucias).not.toContain(GUIONES.fallo.via);
    expect(GUIONES.novena.sucias).not.toContain(GUIONES.novena.via);
  });

  it('en la línea los bytes van de izquierda a derecha, y en el registro, al revés', () => {
    const equis = (estado: Estado): readonly number[] =>
      [0, 1, 2, 3].map((cual) => sitioDelByte(estado, cual).en[0]);
    const [primero] = PASOS['un-acierto'];
    const ultimo: Estado = { ...primero, sitio: 'en-el-registro' };
    expect(equis(primero)).toEqual([...equis(primero)].sort((a, b) => a - b));
    expect(equis(ultimo)).toEqual([...equis(ultimo)].sort((a, b) => b - a));
  });
});
