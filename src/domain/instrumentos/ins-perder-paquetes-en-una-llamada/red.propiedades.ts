/** Todo lo que les puede pasar a los siete primeros paquetes de dos compras, como en `todas.py`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { estaEsperando, iniciar } from './estado.ts';
import type { Accion, DeFuera, DeLaRed, Estado, Reglas } from './estado.ts';
import { reducir } from './red.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/llamadas-remotas/protocolo/resultados.json', 'utf8')),
);
const impreso =
  pasos
    .find(({ id }) => id === 'todas')
    ?.salida.trimEnd()
    .split('\n') ?? [];

const SUERTES = ['llega', 'se-pierde', 'dos-veces'] as const;
const PAQUETES = 7;
const APAGONES = [null, 0, 2, 50, 101, 150] as const;
const DE_1984: Reglas = { conConversacion: true, conTabla: true, comprueba: true, tarda: 0 };

/** El servidor se apaga a esa hora y vuelve treinta milisegundos después. */
const apagon = (hora: number | null): readonly DeFuera[] =>
  hora === null
    ? []
    : [
        { tipo: 'se-apaga', quien: 'servidor', hora },
        { tipo: 'vuelve', quien: 'servidor', hora: hora + 30 },
      ];

function dosCompras(reglas: Reglas, suertes: readonly DeLaRed['tipo'][], cuando: number | null): Estado {
  const luz = [...apagon(cuando)];
  const loQueToca = ({ cola: [primero] }: Estado): Accion => {
    const [orden] = luz;
    if (orden !== undefined && (primero === undefined || orden.hora <= primero.hora)) {
      luz.shift();
      return orden;
    }
    if (primero?.que.tipo !== 'entrega') return { tipo: 'suena' };
    return { tipo: primero.que.copia ? 'llega' : (suertes[primero.que.envio - 1] ?? 'llega') };
  };
  let estado = iniciar({
    reglas,
    compradores: ['ana', 'bea'],
    averias: { paquetes: true, cliente: 0, servidor: 1 },
    guion: [],
    sePierden: [],
  });
  for (const nombre of ['ana', 'bea']) {
    estado = reducir(estado, { tipo: 'compra', nombre, hora: estado.ahora }).estado;
    while (estaEsperando(estado.cliente)) estado = reducir(estado, loQueToca(estado)).estado;
  }
  return estado;
}

/** Los 2187 destinos de los siete primeros. */
const DESTINOS = Array.from({ length: SUERTES.length ** PAQUETES }, (_, cual) =>
  Array.from(
    { length: PAQUETES },
    (__, i) => SUERTES[Math.floor(cual / SUERTES.length ** i) % SUERTES.length] ?? 'llega',
  ),
);

function todas(titulo: string, reglas: Reglas): readonly string[] {
  const casos = new Map<string, number>();
  for (const suertes of DESTINOS)
    for (const cuando of APAGONES) {
      const { dichos, vendidas } = dosCompras(reglas, suertes, cuando);
      for (const { nombre, butaca } of dichos) {
        const veces = vendidas.filter((una) => una === nombre).length;
        const que = `  ${(butaca === null ? 'falla' : 'contesta').padEnd(8)} y se ha ejecutado ${veces} ${veces === 1 ? 'vez  ' : 'veces'}  `;
        casos.set(que, (casos.get(que) ?? 0) + 1);
      }
    }
  const total = [...casos.values()].reduce((suma, cuantas) => suma + cuantas, 0);
  return [
    `${titulo}, ${total} llamadas`,
    ...[...casos]
      .sort(([una], [otra]) => (una < otra ? -1 : 1))
      .map(([que, cuantas]) => que + String(cuantas).padStart(6)),
  ];
}

it.each<[string, Reglas]>([
  ['como en 1984', DE_1984],
  ['sin la tabla de números', { ...DE_1984, conTabla: false }],
  ['sin comprobar el identificador', { ...DE_1984, comprueba: false }],
])(
  '%s, las veces que se ejecuta cada una son las del programa',
  (titulo, reglas) => {
    const cuenta = todas(titulo, reglas);
    const desde = impreso.indexOf(cuenta[0] ?? '');
    expect(cuenta).toEqual(impreso.slice(desde, desde + cuenta.length));
    // No falta ninguna: detrás viene otro título o se acaba.
    expect(impreso[desde + cuenta.length]?.startsWith('  ') ?? false).toBe(false);
  },
  60_000,
);
