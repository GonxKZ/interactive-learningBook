import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { estaEsperando, iniciar, losEnvios } from './estado.ts';
import type { Configuracion, DeFuera, Estado, Reglas, Renglon, Suceso } from './estado.ts';
import { alternativas, reducir, siguiente } from './red.ts';

/** Lo que imprime el programa del capítulo en cada caso. */
const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/llamadas-remotas/protocolo/resultados.json', 'utf8')),
);
const impreso = (id: string): readonly string[] =>
  pasos
    .find((paso) => paso.id === id)
    ?.salida.trimEnd()
    .split('\n') ?? [];

const REGLAS: Reglas = { conConversacion: true, conTabla: true, comprueba: true, tarda: 0 };
const compra = (nombre: string, hora = 0): DeFuera => ({ tipo: 'compra', nombre, hora });
const SEGUIDAS = [compra('ana'), compra('bea'), compra('caro')];
const con = (reglas: Partial<Reglas>, resto: Partial<Configuracion> = {}): Configuracion => ({
  reglas: { ...REGLAS, ...reglas },
  compradores: (resto.guion ?? SEGUIDAS).flatMap((orden) => (orden.tipo === 'compra' ? [orden.nombre] : [])),
  averias: { paquetes: false, cliente: 0, servidor: 0 },
  guion: SEGUIDAS,
  sePierden: [],
  ...resto,
});

const FALLOS = { 'se-rinde': 'no contesta', rechazada: 'el servidor ya no es el de antes' };

/** Lo escribe como `red.di`. */
const escribir = (hora: number, que: string): string => `${String(hora).padStart(7)} ms  ${que}`;
function delRenglon(renglon: Renglon): string {
  if (renglon.tipo !== 'envio')
    return escribir(
      renglon.hora,
      renglon.quien === 'cliente'
        ? 'el cliente se apaga y vuelve'
        : renglon.tipo === 'vuelve'
          ? 'vuelve, con otro reloj'
          : 'el servidor se apaga',
    );
  const { de, hora, suerte, paquete } = renglon;
  const [desde, hacia] = de === 'cliente' ? ['cliente', 'servidor'] : ['servidor', 'cliente'];
  return escribir(
    hora,
    `${desde} → ${hacia}  ${paquete.clase} ${paquete.numero}${paquete.pideAcuse ? ', pide acuse' : ''}${suerte === 'se-pierde' ? '   SE PIERDE' : ''}`,
  );
}
function delSuceso(suceso: Suceso, hora: number): readonly string[] {
  if (suceso.tipo === 'le-dicen')
    return [escribir(hora, `${suceso.nombre} tiene la butaca ${suceso.butaca}`)];
  return suceso.tipo === 'se-rinde' || suceso.tipo === 'rechazada'
    ? [escribir(hora, `${suceso.nombre} no sabe si tiene entrada: ${FALLOS[suceso.tipo]}`)]
    : [];
}

/** Con `espera`, sigue un segundo después de la última compra, como el programa en los casos normales. */
function cuenta(configuracion: Configuracion, espera: number): readonly string[] {
  let estado = iniciar(configuracion);
  let limite = Infinity;
  const horas: { readonly hora: number; readonly que: string; readonly renglon: number }[] = [];
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
    const paso = reducir(estado, accion);
    if (paso.estado.ahora > limite) break;
    estado = paso.estado;
    for (const suceso of paso.sucesos)
      for (const que of delSuceso(suceso, estado.ahora))
        horas.push({ hora: estado.ahora, que, renglon: estado.diario.length });
    if (estado.guion.length === 0 && !estaEsperando(estado.cliente))
      limite = Math.min(limite, estado.ahora + espera);
    if (limite === estado.ahora && espera === 0) break;
  }
  const renglones = estado.diario.flatMap((renglon, i) => [
    ...horas.filter((una) => una.renglon === i).map(({ que }) => que),
    ...(renglon.tipo === 'se-apaga' && renglon.quien === 'cliente' ? [] : [delRenglon(renglon)]),
  ]);
  return [
    ...renglones,
    ...horas.filter((una) => una.renglon === estado.diario.length).map(({ que }) => que),
    `${losEnvios(estado).length} paquetes. Entradas vendidas: ${estado.vendidas.join(' ')}`,
  ];
}

const apagon = (quien: 'cliente' | 'servidor', a: number, vuelve = a): readonly DeFuera[] => [
  { tipo: 'se-apaga', quien, hora: a },
  { tipo: 'vuelve', quien, hora: vuelve },
];
const SE_APAGA_EL_SERVIDOR = [compra('ana'), compra('bea'), ...apagon('servidor', 22, 62)];
const SE_APAGA_EL_CLIENTE = [...SEGUIDAS, ...apagon('cliente', 1006), compra('dani')];

describe('sale lo mismo que en el programa del capítulo', () => {
  it.each<[string, Configuracion, number]>([
    ['seguidas', con({}), 1000],
    ['despacio', con({}, { guion: [compra('ana'), compra('bea', 1002)] }), 1000],
    ['larga', con({ tarda: 150 }, { guion: [compra('ana')] }), 0],
    ['se-pierde-la-llamada', con({}, { sePierden: [3] }), 1000],
    ['se-pierde-el-resultado', con({}, { sePierden: [4] }), 1000],
    ['sin-tabla', con({ conTabla: false }, { sePierden: [4] }), 1000],
    ['cae-el-servidor', con({}, { sePierden: [4], guion: SE_APAGA_EL_SERVIDOR }), 0],
    ['sin-identificador', con({ comprueba: false }, { sePierden: [4], guion: SE_APAGA_EL_SERVIDOR }), 0],
    ['cae-el-cliente', con({}, { guion: SE_APAGA_EL_CLIENTE }), 0],
    ['sin-conversacion', con({ conConversacion: false }, { guion: SE_APAGA_EL_CLIENTE }), 0],
    [
      'butaca-ajena',
      con({ conConversacion: false }, { guion: [compra('ana'), ...apagon('cliente', 52), compra('dani')] }),
      0,
    ],
  ])('%s', (id, configuracion, espera) => {
    expect(cuenta(configuracion, espera)).toEqual(impreso(id));
  });
});

describe('quien elige puede cambiar la historia', () => {
  const inicial = iniciar(
    con(
      { conConversacion: false },
      { guion: SE_APAGA_EL_CLIENTE, averias: { paquetes: false, cliente: 1, servidor: 0 } },
    ),
  );
  const hasta = (estado: Estado, para: (estado: Estado) => boolean): Estado => {
    let actual = estado;
    for (let accion = siguiente(actual); accion !== null && !para(actual); accion = siguiente(actual))
      actual = reducir(actual, accion).estado;
    return actual;
  };

  it('si se apaga cuando solo ha comprado Ana, el resto del guion se tira y compra Dani', () => {
    const unaCompra = hasta(inicial, ({ dichos }) => dichos.length === 1);
    expect(alternativas(unaCompra)).toEqual([
      { tipo: 'compra', nombre: 'bea', hora: 0 },
      { tipo: 'suena' },
      { tipo: 'compra', nombre: 'dani', hora: 2 },
      { tipo: 'se-apaga', quien: 'cliente', hora: 2 },
    ]);
    const apagado = reducir(unaCompra, { tipo: 'se-apaga', quien: 'cliente', hora: 2 }).estado;
    const final = hasta(apagado, ({ dichos }) => dichos.length === 2);
    expect(final.vendidas).toEqual(['ana']);
    expect(final.dichos).toEqual([
      { nombre: 'ana', butaca: 1 },
      { nombre: 'dani', butaca: 1 },
    ]);
  });

  it('si el servidor ya ha tirado el resultado, Dani espera más de ocho minutos y nadie le contesta', () => {
    const tirado = hasta(inicial, ({ dichos }) => dichos.length === 1);
    const confirmado = [1, 2, 3].reduce(
      (estado) => reducir(estado, { tipo: estado.cola[0]?.que.tipo === 'alarma' ? 'suena' : 'llega' }).estado,
      tirado,
    );
    expect(confirmado.servidor?.ultima?.resultado).toBe('tirado');
    const apagado = reducir(confirmado, {
      tipo: 'se-apaga',
      quien: 'cliente',
      hora: confirmado.ahora,
    }).estado;
    const final = hasta(apagado, ({ dichos }) => dichos.length === 2);
    expect(final.dichos.at(-1)).toEqual({ nombre: 'dani', butaca: null });
    expect(final.ahora).toBeGreaterThan(8 * 60_000);
    expect(final.vendidas).toEqual(['ana']);
  });
});
