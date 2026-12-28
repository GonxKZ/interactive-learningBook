/**
 * Tres sucursales que se mandan dinero y una foto que se hace mientras tanto, con las mismas dos reglas que `banco.py`. Quien se
 * anota guarda lo que tiene y manda un marcador por cada canal. Lo que llega por un canal antes que su marcador iba de camino.
 */
export const SUCURSALES = ['norte', 'sur', 'este'] as const;
export type Nombre = (typeof SUCURSALES)[number];
export const TIENEN = 100;
export const HAY = TIENEN * SUCURSALES.length;

export interface Canal {
  readonly de: Nombre;
  readonly a: Nombre;
}
/** Un canal en cada sentido entre cada dos. */
export const CANALES: readonly Canal[] = SUCURSALES.flatMap((de) =>
  SUCURSALES.filter((a) => a !== de).map((a) => ({ de, a })),
);
export const mismoCanal = (uno: Canal, otro: Canal): boolean => uno.de === otro.de && uno.a === otro.a;

export interface Mensaje {
  /** Por orden de salida, contando todos. */
  readonly numero: number;
  /** El dinero, o `null` si es un marcador. */
  readonly cuanto: number | null;
}
export interface Envio {
  readonly a: Nombre;
  readonly cuanto: number;
}
export interface Sucursal {
  readonly nombre: Nombre;
  readonly dinero: number;
  /** Los envíos que le quedan por hacer. */
  readonly planes: readonly Envio[];
  /** Lo que tenía al anotarse, o `null` si aún no se ha anotado. */
  readonly anotado: number | null;
  /** De quién ha llegado ya el marcador. */
  readonly cerrados: readonly Nombre[];
  /** Lo que llegó después de anotarse y antes que el marcador. */
  readonly enCamino: readonly { readonly de: Nombre; readonly cuanto: number }[];
}
export interface Banco {
  readonly sucursales: readonly Sucursal[];
  readonly colas: readonly (Canal & { readonly mensajes: readonly Mensaje[] })[];
  readonly salidos: number;
}

/** Los envíos de `mezclas.py`. */
export const PLANES: Readonly<Record<Nombre, readonly Envio[]>> = {
  norte: [
    { a: 'sur', cuanto: 10 },
    { a: 'sur', cuanto: 30 },
  ],
  sur: [{ a: 'este', cuanto: 20 }],
  este: [{ a: 'norte', cuanto: 40 }],
};
export const bancoNuevo: Banco = {
  sucursales: SUCURSALES.map((nombre) => ({
    nombre,
    dinero: TIENEN,
    planes: PLANES[nombre],
    anotado: null,
    cerrados: [],
    enCamino: [],
  })),
  colas: CANALES.map((canal) => ({ ...canal, mensajes: [] })),
  salidos: 0,
};

const NADIE: Sucursal = { nombre: 'norte', dinero: 0, planes: [], anotado: null, cerrados: [], enCamino: [] };
export const laDe = ({ sucursales }: Banco, nombre: Nombre): Sucursal =>
  sucursales.find((una) => una.nombre === nombre) ?? NADIE;
export const colaDe = ({ colas }: Banco, canal: Canal): readonly Mensaje[] =>
  colas.find((una) => mismoCanal(una, canal))?.mensajes ?? [];

const conSucursal = (banco: Banco, nueva: Sucursal): Banco => ({
  ...banco,
  sucursales: banco.sucursales.map((una) => (una.nombre === nueva.nombre ? nueva : una)),
});
const enviar = (banco: Banco, canal: Canal, cuanto: number | null): Banco => ({
  ...banco,
  salidos: banco.salidos + 1,
  colas: banco.colas.map((una) =>
    mismoCanal(una, canal)
      ? { ...una, mensajes: [...una.mensajes, { numero: banco.salidos + 1, cuanto }] }
      : una,
  ),
});

/** Hace el primer envío que le queda. */
export function mandar(banco: Banco, quien: Nombre): Banco {
  const suya = laDe(banco, quien);
  const [envio, ...planes] = suya.planes;
  if (envio === undefined) return banco;
  const con = conSucursal(banco, { ...suya, dinero: suya.dinero - envio.cuanto, planes });
  return enviar(con, { de: quien, a: envio.a }, envio.cuanto);
}
/** Guarda lo que tiene y manda un marcador por cada canal. */
export function anotarse(banco: Banco, quien: Nombre): Banco {
  const suya = laDe(banco, quien);
  if (suya.anotado !== null) return banco;
  return CANALES.filter(({ de }) => de === quien).reduce(
    (con, canal) => enviar(con, canal, null),
    conSucursal(banco, { ...suya, anotado: suya.dinero }),
  );
}
/** Llega el mensaje que está en ese lugar de la cola. */
export function recibir(banco: Banco, canal: Canal, lugar: number): Banco {
  const mensaje = colaDe(banco, canal)[lugar];
  if (mensaje === undefined) return banco;
  const { de, a } = canal;
  const sin: Banco = {
    ...banco,
    colas: banco.colas.map((una) =>
      mismoCanal(una, canal) ? { ...una, mensajes: una.mensajes.filter((_, i) => i !== lugar) } : una,
    ),
  };
  if (mensaje.cuanto === null) {
    const con = anotarse(sin, a);
    const suya = laDe(con, a);
    return conSucursal(con, { ...suya, cerrados: [...suya.cerrados, de] });
  }
  const suya = laDe(sin, a);
  const ibaDeCamino = suya.anotado !== null && !suya.cerrados.includes(de);
  return conSucursal(sin, {
    ...suya,
    dinero: suya.dinero + mensaje.cuanto,
    enCamino: ibaDeCamino ? [...suya.enCamino, { de, cuanto: mensaje.cuanto }] : suya.enCamino,
  });
}

export const haAcabado = ({ anotado, cerrados }: Sucursal): boolean =>
  anotado !== null && cerrados.length === SUCURSALES.length - 1;
/** Lo que pone en la foto una sucursal: lo que tenía y lo que le venía. */
export const enLaFoto = ({ anotado, enCamino }: Sucursal): number =>
  (anotado ?? 0) + enCamino.reduce((suma, { cuanto }) => suma + cuanto, 0);
/** Lo que suma la foto, o `null` si no está terminada. */
export const total = ({ sucursales }: Banco): number | null =>
  sucursales.every(haAcabado) ? sucursales.reduce((suma, una) => suma + enLaFoto(una), 0) : null;
/** Todo el dinero que hay de verdad: el de las cajas y el que va por los tubos. */
export const deVerdad = ({ sucursales, colas }: Banco): number =>
  sucursales.reduce((suma, { dinero }) => suma + dinero, 0) +
  colas.flatMap(({ mensajes }) => mensajes).reduce((suma, { cuanto }) => suma + (cuanto ?? 0), 0);

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

export type Paso =
  | { readonly tipo: 'manda'; readonly quien: Nombre }
  | { readonly tipo: 'anota'; readonly quien: Nombre }
  | { readonly tipo: 'llega'; readonly de: Nombre; readonly a: Nombre; readonly lugar: number };

export const haEmpezadoLaFoto = ({ sucursales }: Banco): boolean =>
  sucursales.some(({ anotado }) => anotado !== null);
/** Todo lo que puede pasar ahora. Con los canales en orden, de cada cola solo puede llegar el primero. */
export function losQueCaben(
  banco: Banco,
  enOrden: boolean,
  empiezan: readonly Nombre[] = SUCURSALES,
): readonly Paso[] {
  return [
    ...banco.sucursales.flatMap(({ nombre, planes }): readonly Paso[] =>
      planes.length > 0 ? [{ tipo: 'manda', quien: nombre }] : [],
    ),
    ...(haEmpezadoLaFoto(banco) ? [] : empiezan.map((quien): Paso => ({ tipo: 'anota', quien }))),
    ...banco.colas.flatMap(({ de, a, mensajes }) =>
      mensajes.slice(0, enOrden ? 1 : undefined).map((_, lugar): Paso => ({ tipo: 'llega', de, a, lugar })),
    ),
  ];
}
export function dar(banco: Banco, paso: Paso): Banco {
  switch (paso.tipo) {
    case 'manda':
      return mandar(banco, paso.quien);
    case 'anota':
      return anotarse(banco, paso.quien);
    case 'llega':
      return recibir(banco, paso, paso.lugar);
  }
}
export const mismoPaso = (uno: Paso, otro: Paso): boolean =>
  uno.tipo === 'llega' && otro.tipo === 'llega'
    ? mismoCanal(uno, otro) && uno.lugar === otro.lugar
    : uno.tipo !== 'llega' && otro.tipo !== 'llega' && uno.tipo === otro.tipo && uno.quien === otro.quien;
