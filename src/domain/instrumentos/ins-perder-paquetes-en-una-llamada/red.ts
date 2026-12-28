/** Qué puede ocurrir ahora, qué ocurre si nadie elige, y cómo cambia todo cuando ocurre. */
import { elOtro, escrita, estaEsperando, identificadorTras, losEnvios } from './estado.ts';
import type { Accion, Cliente, DeFuera, DeLaRed, Estado, Paso, Quien, Suceso, Suerte } from './estado.ts';
import {
  llamar,
  porOrden,
  recibeElCliente,
  recibeElServidor,
  sinAlarma,
  venceElCliente,
  venceElServidor,
} from './maquinas.ts';

const NO_PROCEDE = (estado: Estado): Paso => ({ estado, sucesos: [{ tipo: 'no-procede' }] });

/* — Lo que viene de fuera: las compras y los apagones ————————————————————————————————— */

const esLaMismaOrden = (una: DeFuera, otra: DeFuera): boolean => {
  if (una.tipo === 'compra') return otra.tipo === 'compra' && una.nombre === otra.nombre;
  return otra.tipo !== 'compra' && una.tipo === otra.tipo && una.quien === otra.quien;
};

/** Si es lo que tocaba, el guion sigue. Si no, se tira, porque la historia ya es otra. */
function segunElGuion(estado: Estado, accion: DeFuera): Estado {
  const [tocaba, ...resto] = estado.guion;
  // El tiempo no puede saltarse lo que está por llegar.
  const tope = estado.cola[0]?.hora ?? Infinity;
  return {
    ...estado,
    ahora: Math.max(estado.ahora, Math.min(accion.hora, tope)),
    guion: tocaba !== undefined && esLaMismaOrden(accion, tocaba) ? resto : [],
  };
}

function comprar(antes: Estado, accion: DeFuera & { readonly tipo: 'compra' }): Paso {
  const { cliente, faltan } = antes;
  if (cliente === null || estaEsperando(cliente) || !faltan.includes(accion.nombre)) return NO_PROCEDE(antes);
  const estado = segunElGuion(antes, accion);
  return llamar({ ...estado, faltan: faltan.filter((nombre) => nombre !== accion.nombre) }, accion.nombre);
}

function apagar(antes: Estado, accion: DeFuera & { readonly quien: Quien }): Paso {
  const { quien } = accion;
  if (antes[quien] === null) return NO_PROCEDE(antes);
  const estado = sinAlarma(segunElGuion(antes, accion), quien);
  const aMedias =
    quien === 'cliente' && estaEsperando(antes.cliente) ? (antes.cliente?.llamada?.nombre ?? null) : null;
  return {
    estado: {
      ...estado,
      [quien]: null,
      averias: { ...estado.averias, [quien]: Math.max(0, estado.averias[quien] - 1) },
      dichos: aMedias === null ? estado.dichos : [...estado.dichos, { nombre: aMedias, butaca: null }],
      diario: [...estado.diario, { tipo: 'se-apaga', quien, hora: estado.ahora }],
    },
    sucesos: [{ tipo: 'se-apaga', quien, aMedias }],
  };
}

function encender(antes: Estado, accion: DeFuera & { readonly quien: Quien }): Paso {
  const { quien } = accion;
  if (antes[quien] !== null) return NO_PROCEDE(antes);
  const estado = segunElGuion(antes, accion);
  const { conConversacion } = estado.reglas;
  const arranques = { ...estado.arranques, [quien]: estado.arranques[quien] + 1 };
  const identificador = identificadorTras(arranques.servidor);
  const conversacion = conConversacion ? arranques.cliente + 1 : 1;
  const cliente: Cliente = { conversacion, numero: 0, identificador, llamada: null };
  return {
    estado: {
      ...estado,
      ...(quien === 'cliente' ? { cliente } : { servidor: { identificador, ultima: null } }),
      arranques,
      diario: [...estado.diario, { tipo: 'vuelve', quien, hora: estado.ahora }],
    },
    sucesos: [{ tipo: 'vuelve', quien, conversacion: conConversacion ? conversacion : null, identificador }],
  };
}

/* — Lo que hay en la red ———————————————————————————————————————————————————————————— */

const conSuerte = (estado: Estado, envio: number, suerte: Suerte): Estado => ({
  ...estado,
  diario: estado.diario.map((renglon) =>
    renglon.tipo === 'envio' && renglon.envio === envio ? { ...renglon, suerte } : renglon,
  ),
});

/** Lo que se hace con un paquete viejo, con uno de otra llamada o con uno del que no hay nada apuntado: tirarlo. */
const NO_LE_SIRVE: ReadonlySet<Suceso['tipo']> = new Set(['vieja', 'de-otra', 'sin-fila']);

/** Saca lo primero de la cola y hace que ocurra. */
function ocurrir(antes: Estado, { tipo }: DeLaRed): Paso {
  const [primero, ...cola] = antes.cola;
  if (primero === undefined) return NO_PROCEDE(antes);
  const { hora, que } = primero;
  const estado = { ...antes, cola, ahora: Math.max(antes.ahora, hora) };
  if (que.tipo === 'alarma') {
    if (tipo !== 'suena') return NO_PROCEDE(antes);
    return que.de === 'cliente' ? venceElCliente(estado) : venceElServidor(estado);
  }
  const envio = losEnvios(antes).find((uno) => uno.envio === que.envio);
  if (tipo === 'suena' || envio === undefined) return NO_PROCEDE(antes);
  const { de, paquete } = envio;
  const con = (este: Estado, suerte: Suerte, suceso: 'se-pierde' | 'nadie'): Paso => ({
    estado: conSuerte(este, envio.envio, suerte),
    sucesos: [
      { tipo: suceso, envio: envio.envio, clase: paquete.clase, cual: escrita(antes.reglas, paquete) },
    ],
  });
  if (tipo === 'se-pierde') return con(estado, 'se-pierde', 'se-pierde');
  // La segunda llega justo detrás de la primera, antes que nada de lo que esta provoque.
  const doble = tipo === 'dos-veces' && !que.copia;
  const otra = { hora: estado.ahora, turno: primero.turno, que: { ...que, copia: true } } as const;
  const conCopia = doble ? { ...estado, cola: [otra, ...cola].toSorted(porOrden) } : estado;
  const hacia = elOtro(de);
  if (antes[hacia] === null) return con(conCopia, doble ? 'falta-otra' : 'nadie', 'nadie');
  const suerte = doble ? 'falta-otra' : que.copia ? 'dos-veces' : 'llega';
  const entregado = conSuerte(conCopia, envio.envio, suerte);
  const paso = hacia === 'cliente' ? recibeElCliente(entregado, envio) : recibeElServidor(entregado, envio);
  const noSirve = paso.sucesos.some((suceso) => NO_LE_SIRVE.has(suceso.tipo));
  return noSirve && suerte === 'llega'
    ? { ...paso, estado: conSuerte(paso.estado, envio.envio, 'tirado') }
    : paso;
}

/** Acepta cualquier acción en cualquier estado. */
export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'compra':
      return comprar(estado, accion);
    case 'se-apaga':
      return apagar(estado, accion);
    case 'vuelve':
      return encender(estado, accion);
    case 'llega':
    case 'se-pierde':
    case 'dos-veces':
    case 'suena':
      return ocurrir(estado, accion);
  }
}

/* — Lo que puede ocurrir ———————————————————————————————————————————————————————————— */

/** Lo que hace la red si nadie se mete. */
function loSuyo({ cola: [primero], sePierden }: Estado): DeLaRed | null {
  if (primero === undefined) return null;
  const { que } = primero;
  if (que.tipo === 'alarma') return { tipo: 'suena' };
  return { tipo: !que.copia && sePierden.includes(que.envio) ? 'se-pierde' : 'llega' };
}

function deLaRed(estado: Estado): readonly DeLaRed[] {
  const propio = loSuyo(estado);
  const que = estado.cola[0]?.que;
  if (propio === null || que === undefined) return [];
  return que.tipo === 'entrega' && !que.copia && estado.averias.paquetes
    ? [{ tipo: 'llega' }, { tipo: 'se-pierde' }, { tipo: 'dos-veces' }]
    : [propio];
}

/** Lo que manda el guion, si ya se puede hacer y no hay nada antes en la cola. */
function delGuion({ guion: [orden], cliente, cola: [primero] }: Estado): DeFuera | null {
  if (orden === undefined) return null;
  if (orden.tipo === 'compra' && (cliente === null || estaEsperando(cliente))) return null;
  return primero === undefined || orden.hora <= primero.hora ? orden : null;
}

/** Compra el siguiente, o el último sin esperar a los de en medio. Se puede apagar lo que quede por apagar. */
function deFuera(estado: Estado): readonly DeFuera[] {
  const { cliente, servidor, faltan, averias, ahora: hora } = estado;
  const queda = faltan.length > 0 || estaEsperando(cliente);
  const compran =
    cliente === null || estaEsperando(cliente)
      ? []
      : [...new Set([...faltan.slice(0, 1), ...faltan.slice(-1)])];
  return [
    ...compran.map((nombre): DeFuera => ({ tipo: 'compra', nombre, hora })),
    ...(['cliente', 'servidor'] as const).flatMap((quien): readonly DeFuera[] => {
      if ((quien === 'cliente' ? cliente : servidor) === null) return [{ tipo: 'vuelve', quien, hora }];
      return queda && averias[quien] > 0 ? [{ tipo: 'se-apaga', quien, hora }] : [];
    }),
  ];
}

/** Lo que manda el guion va en lugar de lo mismo hecho a otra hora. */
export function alternativas(estado: Estado): readonly Accion[] {
  const orden = delGuion(estado);
  const otras = deFuera(estado);
  if (orden === null) return [...deLaRed(estado), ...otras];
  const resto = otras.filter((otra) => !esLaMismaOrden(otra, orden));
  return [orden, ...deLaRed(estado), ...resto];
}

/**
 * Lo que ocurre si nadie elige. Primero el guion. Si ya no lo hay, se espera a que contesten, vuelve lo que esté
 * apagado y compra el último. Después, lo que quede en la red.
 */
export function siguiente(estado: Estado): Accion | null {
  const orden = delGuion(estado);
  if (orden !== null) return orden;
  const red = loSuyo(estado);
  if (estado.guion.length > 0 && red !== null) return red;
  const enMarcha = estaEsperando(estado.cliente) || estado.cola[0]?.que.tipo === 'entrega';
  if (red !== null && enMarcha) return red;
  const otras = deFuera(estado);
  return (
    otras.find(({ tipo }) => tipo === 'vuelve') ??
    otras.findLast(({ tipo }) => tipo === 'compra') ??
    red ??
    otras[0] ??
    null
  );
}
