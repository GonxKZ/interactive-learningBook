/** Las casillas dibujadas y los números que se dicen de ellas son los de la tabla que llena `maglev/tabla.py`. */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { estadoDelPaso, montaje } from '#contenido/laminas/lam-camino-de-un-paquete-por-maglev/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-camino-de-un-paquete-por-maglev/relatos.ts';

const CASILLAS = 65_537;
const EL_QUE_SE_CAE = '10.0.4.21';
const LOS_DEMAS = ['10.0.4.22', '10.0.4.23', '10.0.4.24'] as const;

/** Los ocho primeros bytes de su SHA-256, como en el programa. */
const numero = (texto: string): bigint => createHash('sha256').update(texto).digest().readBigUInt64BE(0);

/** Por turnos, cada servidor coge la primera casilla de su lista que quede libre. */
function llena(servidores: readonly string[]): readonly string[] {
  const listas = servidores.map((nombre) => ({
    nombre,
    casilla: Number(numero(`${nombre}/empieza`) % BigInt(CASILLAS)),
    salta: Number(numero(`${nombre}/salta`) % BigInt(CASILLAS - 1)) + 1,
  }));
  const tabla = Array.from({ length: CASILLAS }, () => '');
  for (let ocupadas = 0; ocupadas < CASILLAS; ocupadas += 1) {
    const lista = listas[ocupadas % listas.length];
    if (lista === undefined) break;
    while (tabla[lista.casilla] !== '') lista.casilla = (lista.casilla + lista.salta) % CASILLAS;
    tabla[lista.casilla] = lista.nombre;
  }
  return tabla;
}

const deCuatro = llena([EL_QUE_SE_CAE, ...LOS_DEMAS]);
const deTres = llena(LOS_DEMAS);

/** El color de cada casilla que se ve en ese paso, en orden. */
const colores = (recorrido: string, paso: number): readonly string[] =>
  montaje(estadoDelPaso(recorrido, paso))
    .solidos.filter(({ id }) => /^casilla-\d+$/u.test(id))
    .map(({ material, tono = 0 }) => `${material} ${String(tono)}`);

describe('la tabla de Maglev', () => {
  it('las casillas que se ven son las primeras, antes y después de quitar un servidor', () => {
    const [antes, sinEl] = [colores('de-ida', 3), colores('se-cae-el-servidor', 2)];
    expect(antes).toHaveLength(27);
    const parejas = new Set([
      ...antes.map((color, i) => `${deCuatro[i] ?? ''} ${color}`),
      ...sinEl.map((color, i) => `${deTres[i] ?? ''} ${color}`),
    ]);
    // Cuatro servidores y un solo color para cada uno.
    expect(parejas.size).toBe(4);
    expect(new Set(antes).size).toBe(4);
    expect(new Set(sinEl).size).toBe(3);
    expect(antes.filter((color, i) => color !== sinEl[i])).toHaveLength(3);
  });

  it('la casilla de esta conexión era de la 10.0.4.21 y pasa a la 10.0.4.24', () => {
    expect([deCuatro[11], deTres[11]]).toEqual([EL_QUE_SE_CAE, '10.0.4.24']);
  });

  it('cambian las suyas y las otras que dice el relato', () => {
    const suyas = deCuatro.filter((servidor) => servidor === EL_QUE_SE_CAE).length;
    const otras = deCuatro.filter((servidor, i) => servidor !== EL_QUE_SE_CAE && servidor !== deTres[i]);
    const conMiles = String(suyas).replace(/(\d{3})$/u, '\u202f$1');
    const relato = (RELATOS['maglev/tabla']?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join(' ');
    expect(relato).toContain(`cuenta sus ${conMiles} y otras ${String(otras.length)} que`);
  });
});
