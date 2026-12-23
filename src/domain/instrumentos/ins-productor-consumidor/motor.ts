import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import {
  BLOQUES_POR_TROZO,
  VACIA,
  buscar,
  cambiarDeMonton,
  cuentaDe,
  demasiadoVacio,
  destinoDe,
  dondeHay,
  elQueSobra,
  enUso,
  ocupar,
  recogerBuzon,
  soltar,
  traerTrozo,
} from './reparto.ts';
import type { Destino, Hilo, Reparticion, Reparto, Sitio } from './reparto.ts';

export type Accion =
  | { readonly tipo: 'pedir'; readonly hilo: Hilo; readonly cuantos: number }
  | { readonly tipo: 'liberar'; readonly hilo: Hilo; readonly objeto: string }
  | { readonly tipo: 'liberar-todos'; readonly hilo: Hilo }
  | { readonly tipo: 'elegir'; readonly reparto: Reparto };

export interface Configuracion {
  readonly reparto: Reparto;
  /** Lo que hará el programa si nadie toca nada. */
  readonly guion: readonly Accion[];
}

export interface Objeto {
  readonly nombre: string;
  /** Quién lo pidió. */
  readonly hilo: Hilo;
}

export interface Estado extends Reparticion {
  /** Los que siguen vivos, del más antiguo al más reciente. */
  readonly objetos: readonly Objeto[];
  /** Los que ha habido como mucho a la vez. */
  readonly maximo: number;
  /** Cuántos se han pedido. De aquí sale el nombre del siguiente. */
  readonly pedidos: number;
  readonly guion: readonly Accion[];
}

export type Hecho =
  | { readonly tipo: 'entrega'; readonly hilo: Hilo; readonly objetos: readonly string[] }
  | { readonly tipo: 'trozo-nuevo'; readonly hilo: Hilo; readonly trozo: number }
  | { readonly tipo: 'recoge'; readonly hilo: Hilo; readonly cuantos: number }
  | { readonly tipo: 'del-global'; readonly hilo: Hilo; readonly trozo: number }
  | {
      readonly tipo: 'libera';
      readonly hilo: Hilo;
      readonly objetos: readonly string[];
      readonly destino: Destino;
      /** De quién es el buzón, si va a uno. */
      readonly amo: Hilo | null;
    }
  | { readonly tipo: 'al-global'; readonly hilo: Hilo; readonly trozo: number; readonly vivos: number }
  | { readonly tipo: 'elige'; readonly reparto: Reparto }
  | { readonly tipo: 'sin-sitio'; readonly hilo: Hilo }
  | { readonly tipo: 'no-existe'; readonly objeto: string }
  | { readonly tipo: 'cantidad-imposible' | 'nada-que-liberar' | 'ya-elegido' };

/** Lo que ha ocurrido y las piezas que han cambiado al ocurrir. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const ABECEDARIO = 'abcdefghijklmnopqrstuvwxyz';

/** `a`, `b`… y después de la `z`, `a2`, `b2`. Ningún objeto hereda el nombre de otro. */
function nombre(lugar: number): string {
  const vuelta = Math.floor(lugar / ABECEDARIO.length);
  return ABECEDARIO.charAt(lugar % ABECEDARIO.length) + (vuelta === 0 ? '' : String(vuelta + 1));
}

function entregar(estado: Estado, hilo: Hilo, sitio: Sitio): Paso {
  const objeto = nombre(estado.pedidos);
  const objetos = [...estado.objetos, { nombre: objeto, hilo }];
  return {
    estado: {
      ...estado,
      ...ocupar(estado, hilo, sitio, objeto),
      objetos,
      maximo: Math.max(estado.maximo, objetos.length),
      pedidos: estado.pedidos + 1,
    },
    hecho: { tipo: 'entrega', hilo, objetos: [objeto] },
  };
}

/** Lo siguiente que hace falta para que el hilo tenga un bloque más. */
function acercar(estado: Estado, hilo: Hilo): Paso {
  const fuente = dondeHay(estado, hilo);
  switch (fuente.tipo) {
    case 'hueco':
      return entregar(estado, hilo, fuente.sitio);
    case 'buzon':
      return {
        estado: { ...estado, ...recogerBuzon(estado, hilo) },
        hecho: { tipo: 'recoge', hilo, cuantos: estado.buzones[hilo].length },
      };
    case 'global':
      return {
        estado: { ...estado, ...cambiarDeMonton(estado, fuente.trozo, hilo) },
        hecho: { tipo: 'del-global', hilo, trozo: fuente.trozo },
      };
    case 'sistema':
      return {
        estado: { ...estado, ...traerTrozo(estado, hilo) },
        hecho: { tipo: 'trozo-nuevo', hilo, trozo: estado.trozos.length + 1 },
      };
    case 'agotada':
      return { estado, hecho: { tipo: 'sin-sitio', hilo } };
  }
}

/** Dos entregas seguidas se cuentan juntas, y dos bloques liberados al mismo sitio, también. */
function unir(uno: Hecho | undefined, otro: Hecho): Hecho | null {
  if (uno?.tipo === 'entrega' && otro.tipo === 'entrega') {
    return { ...uno, objetos: [...uno.objetos, ...otro.objetos] };
  }
  if (
    uno?.tipo === 'libera' &&
    otro.tipo === 'libera' &&
    uno.destino === otro.destino &&
    uno.amo === otro.amo
  ) {
    return { ...uno, objetos: [...uno.objetos, ...otro.objetos] };
  }
  return null;
}

const anadir = (pasos: readonly Paso[], paso: Paso): readonly Paso[] => {
  const junto = unir(pasos.at(-1)?.hecho, paso.hecho);
  return junto === null ? [...pasos, paso] : [...pasos.slice(0, -1), { estado: paso.estado, hecho: junto }];
};

function pedir(estado: Estado, hilo: Hilo, cuantos: number): readonly Paso[] {
  if (!Number.isInteger(cuantos) || cuantos < 1 || cuantos > BLOQUES_POR_TROZO) {
    return [{ estado, hecho: { tipo: 'cantidad-imposible' } }];
  }
  let pasos: readonly Paso[] = [];
  let actual = estado;
  while (actual.pedidos < estado.pedidos + cuantos) {
    const paso = acercar(actual, hilo);
    pasos = anadir(pasos, paso);
    if (paso.hecho.tipo === 'sin-sitio') break;
    actual = paso.estado;
  }
  return pasos;
}

function liberarUno(estado: Estado, hilo: Hilo, sitio: Sitio, objeto: string): readonly Paso[] {
  const destino = destinoDe(estado, hilo, sitio);
  const amo = estado.trozos[sitio.trozo - 1]?.de ?? 'global';
  const suelto: Estado = {
    ...estado,
    ...soltar(estado, hilo, sitio),
    objetos: estado.objetos.filter((otro) => otro.nombre !== objeto),
  };
  const libera: Paso = {
    estado: suelto,
    hecho: {
      tipo: 'libera',
      hilo,
      objetos: [objeto],
      destino,
      amo: destino === 'buzon' && amo !== 'global' ? amo : null,
    },
  };
  const sobra = amo === 'global' ? null : elQueSobra(suelto, amo);
  if (amo === 'global' || sobra === null) return [libera];
  const trozo = suelto.trozos[sobra - 1];
  return [
    libera,
    {
      estado: { ...suelto, ...cambiarDeMonton(suelto, sobra, 'global') },
      hecho: { tipo: 'al-global', hilo: amo, trozo: sobra, vivos: trozo === undefined ? 0 : enUso(trozo) },
    },
  ];
}

function liberar(estado: Estado, hilo: Hilo, nombres: readonly string[]): readonly Paso[] {
  let pasos: readonly Paso[] = [];
  let actual = estado;
  for (const objeto of nombres) {
    const sitio = buscar(actual, objeto);
    if (sitio === null) return [{ estado, hecho: { tipo: 'no-existe', objeto } }];
    for (const paso of liberarUno(actual, hilo, sitio, objeto)) {
      pasos = anadir(pasos, paso);
      actual = paso.estado;
    }
  }
  return pasos.length === 0 ? [{ estado, hecho: { tipo: 'nada-que-liberar' } }] : pasos;
}

const empezar = (reparto: Reparto, guion: readonly Accion[]): Estado => ({
  ...VACIA(reparto),
  objetos: [],
  maximo: 0,
  pedidos: 0,
  guion,
});

function aplicar(estado: Estado, accion: Accion): readonly Paso[] {
  switch (accion.tipo) {
    case 'pedir':
      return pedir(estado, accion.hilo, accion.cuantos);
    case 'liberar':
      return liberar(estado, accion.hilo, [accion.objeto]);
    case 'liberar-todos':
      return liberar(
        estado,
        accion.hilo,
        estado.objetos.map((objeto) => objeto.nombre),
      );
    case 'elegir':
      return estado.reparto === accion.reparto && estado.pedidos === 0
        ? [{ estado, hecho: { tipo: 'ya-elegido' } }]
        : [{ estado: empezar(accion.reparto, []), hecho: { tipo: 'elige', reparto: accion.reparto } }];
  }
}

/** Todas las piezas que hay en un instante. */
function todas(estado: Estado): readonly string[] {
  const cola = [...piezas(estado)];
  for (const id of cola) cola.push(...(examinar(estado, id)?.partes ?? []));
  return cola;
}

const cambiadas = (antes: Estado, ahora: Estado): readonly string[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

const esLoMismo = (una: Accion, otra: Accion | undefined): boolean =>
  JSON.stringify(una) === JSON.stringify(otra);

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const pasos = aplicar(estado, accion);
  let antes = estado;
  const sucesos = pasos.map(({ estado: ahora, hecho }): Suceso => {
    const suceso = { ...hecho, piezas: cambiadas(antes, ahora) };
    antes = ahora;
    return suceso;
  });
  if (antes === estado) return { estado, sucesos };
  // Quien hace lo que tocaba sigue el guion, y quien hace otra cosa lo abandona.
  const guion = esLoMismo(accion, estado.guion[0]) ? estado.guion.slice(1) : [];
  return { estado: { ...antes, guion }, sucesos };
}

const HILOS: readonly Hilo[] = [1, 2];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-productor-consumidor',
  iniciar: ({ reparto, guion }) => empezar(reparto, guion),
  reducir,
  siguiente: ({ guion }) => guion[0] ?? null,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre:
        'cada bloque libre está en una sola lista o en un solo buzón, y los que están en uso, en ninguno',
      seCumple: ({ reparto, trozos, listas, buzones }) => {
        const apuntados = [...listas[1], ...listas[2], ...buzones[1], ...buzones[2]].map(
          ({ trozo, lugar }) => `${trozo}-${lugar}`,
        );
        const libres = trozos.flatMap(({ bloques }, puesto) =>
          bloques.flatMap((objeto, lugar) => (objeto === null ? [`${puesto + 1}-${lugar}`] : [])),
        );
        return reparto === 'hoard'
          ? apuntados.length === 0
          : apuntados.length === libres.length && libres.every((sitio) => apuntados.includes(sitio));
      },
    },
    {
      nombre: 'cada objeto vivo tiene su bloque',
      seCumple: (estado) =>
        estado.objetos.every((objeto) => buscar(estado, objeto.nombre) !== null) &&
        estado.trozos.reduce((total, trozo) => total + enUso(trozo), 0) === estado.objetos.length,
    },
    {
      nombre: 'ningún montón de Hoard está demasiado vacío',
      seCumple: (estado) =>
        estado.reparto !== 'hoard' || HILOS.every((hilo) => !demasiadoVacio(cuentaDe(estado, hilo))),
    },
    {
      nombre: 'lo pedido al sistema no pasa del doble de lo que hizo falta y un trozo por hilo',
      seCumple: ({ trozos, maximo }) =>
        trozos.length * BLOQUES_POR_TROZO <= 2 * maximo + HILOS.length * BLOQUES_POR_TROZO,
      exigible: ({ reparto }) => reparto !== 'se-lo-queda',
    },
  ],
};
