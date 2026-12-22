/**
 * Un acceso del procesador, de la dirección al circuito que contesta, en un STM32F429.
 *
 * Cada acceso son dos o tres pasos: en qué región cae la dirección, de qué bit es si está en un alias y qué
 * contesta el circuito que haya allí. El modelo no sabe qué hay grabado en la flash ni qué trae la SRAM al
 * encender, y lo dice en vez de inventarlo.
 */
import { bitDelAlias, DIRECCION_MAXIMA, ocupanteDe, regionDe, STM32F429 } from '#dominio/cortex-m/mapa.ts';
import type { Ocupante } from '#dominio/cortex-m/mapa.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Pedido, Resultado, Suceso } from './estado.ts';
import { bitsQueCambian, escribir, leer, TODOS } from './palabras.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { describirPedido, narrar } from './textos.ts';

const palabraDe = (direccion: number): number => direccion - (direccion % 4);

const cabeEn32Bits = (numero: number): boolean =>
  Number.isInteger(numero) && numero >= 0 && numero <= DIRECCION_MAXIMA;

/** A qué palabra va un acceso y de qué bit es, si va a un alias. Al ejecutar no se traduce nada. */
function destino({ clase, direccion }: Pedido): { readonly palabra: number; readonly bit: number | null } {
  const suyo = clase === 'ejecutar' ? null : bitDelAlias(direccion);
  if (suyo === null) return { palabra: palabraDe(direccion), bit: null };
  return { palabra: palabraDe(suyo.direccion), bit: (suyo.direccion % 4) * 8 + suyo.bit };
}

const guarda = ({ clase }: Ocupante): boolean => clase === 'sram' || clase === 'periferico';

function resolver(estado: Estado, pedido: Pedido, region: IdPieza): Transicion<Estado, Suceso> {
  const { palabra: direccion, bit } = destino(pedido);
  const prohibido = pedido.clase === 'ejecutar' && !regionDe(pedido.direccion).ejecutable;
  const ocupante = prohibido ? null : ocupanteDe(STM32F429, direccion);
  const sinDatos: Resultado = {
    pedido,
    region,
    contesta: ocupante?.id ?? null,
    fallo: prohibido ? 'no-ejecutable' : ocupante === null ? 'nadie-contesta' : null,
    palabra: direccion,
    bit,
    leido: null,
    antes: null,
    despues: null,
    cambian: [],
  };
  const terminar = (resultado: Resultado, palabras = estado.palabras): Transicion<Estado, Suceso> => ({
    estado: { ...estado, enCurso: null, hechos: [...estado.hechos, resultado], palabras },
    sucesos: [{ tipo: 'acaba', resultado }],
  });
  if (ocupante === null || !guarda(ocupante) || pedido.clase === 'ejecutar') return terminar(sinDatos);

  const antes = estado.palabras.find((palabra) => palabra.direccion === direccion) ?? {
    direccion,
    valor: 0,
    conocidos: 0,
  };
  if (pedido.clase === 'leer') return terminar({ ...sinDatos, leido: leer(antes, bit) });
  const despues = escribir(antes, bit, pedido.valor);
  const palabras = [...estado.palabras.filter((palabra) => palabra.direccion !== direccion), despues];
  return terminar(
    {
      ...sinDatos,
      antes: leer(antes, null),
      despues: leer(despues, null),
      cambian: bitsQueCambian(antes, despues),
    },
    palabras.toSorted((una, otra) => una.direccion - otra.direccion),
  );
}

const faltaElAlias = ({ enCurso }: Estado): boolean =>
  enCurso?.bit === null && destino(enCurso.pedido).bit !== null;

function avanzar(estado: Estado): Transicion<Estado, Suceso> {
  const { pendientes, enCurso } = estado;
  if (enCurso === null) {
    const [pedido, ...resto] = pendientes;
    if (pedido === undefined) return { estado, sucesos: [{ tipo: 'no-queda-nada' }] };
    const region = regionDe(pedido.direccion).id;
    return {
      estado: { ...estado, pendientes: resto, enCurso: { pedido, region, bit: null } },
      sucesos: [{ tipo: 'cae', pedido, region }],
    };
  }
  const { palabra, bit } = destino(enCurso.pedido);
  if (bit !== null && faltaElAlias(estado)) {
    return {
      estado: { ...estado, enCurso: { ...enCurso, bit } },
      sucesos: [{ tipo: 'es-un-alias', direccion: palabra, bit }],
    };
  }
  return resolver(estado, enCurso.pedido, enCurso.region);
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'avanzar') return avanzar(estado);
  const { pedido } = accion;
  if (!cabeEn32Bits(pedido.direccion)) return { estado, sucesos: [{ tipo: 'no-es-una-direccion' }] };
  if (!cabeEn32Bits(pedido.valor)) return { estado, sucesos: [{ tipo: 'no-cabe' }] };
  return {
    estado: { ...estado, pendientes: [...estado.pendientes, pedido] },
    sucesos: [{ tipo: 'pedido', pedido }],
  };
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'pedir') return `El programa pide ${describirPedido(accion.pedido)}`;
  if (estado.enCurso !== null) {
    return faltaElAlias(estado)
      ? 'El hardware averigua de qué bit es ese alias'
      : 'Contesta el circuito que haya en esa dirección';
  }
  const [pedido] = estado.pendientes;
  return pedido === undefined ? 'No queda ningún acceso' : `El procesador va a ${describirPedido(pedido)}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-mapa-de-memoria',
  iniciar: ({ accesos, palabras }) => ({
    pendientes: accesos,
    enCurso: null,
    hechos: [],
    palabras: palabras.map((palabra) => ({ ...palabra, conocidos: TODOS })),
  }),
  reducir,
  siguiente: ({ pendientes, enCurso }) =>
    enCurso === null && pendientes.length === 0 ? null : { tipo: 'avanzar' },
  describir,
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'escribir en un alias cambia como mucho un bit',
      seCumple: ({ hechos }) => hechos.every(({ bit, cambian }) => bit === null || cambian.length <= 1),
    },
    {
      nombre: 'un acceso que acaba en fallo no lee ni escribe nada',
      seCumple: ({ hechos }) =>
        hechos.every(
          ({ fallo, leido, cambian }) => fallo === null || (leido === null && cambian.length === 0),
        ),
    },
  ],
};
