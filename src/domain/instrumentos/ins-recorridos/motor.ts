import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './palabras.ts';
import { deEnlace, dePagina, examinar, piezas } from './piezas.ts';
import { abrir, cerrar, mirar, porMirar, siguienteRaiz, sinEmpezar } from './recorrido.ts';
import type { Mirado, Recorrido } from './recorrido.ts';
import { PAGINAS } from './wiki.ts';
import type { Enlaces, Pagina } from './wiki.ts';

export type Accion =
  /** Abrir una página a la que no se ha llegado por ningún enlace. */
  | { readonly tipo: 'abre'; readonly pagina: Pagina }
  /** Mirar un enlace de la última que se ha abierto. */
  | { readonly tipo: 'sigue'; readonly a: Pagina }
  | { readonly tipo: 'vuelve' };

export interface Configuracion {
  readonly enlaces: Enlaces;
  readonly empieza: Pagina;
}

export type Estado = Recorrido;

export type Hecho =
  | {
      readonly tipo: 'abre';
      readonly pagina: Pagina;
      readonly hora: number;
      /** Si antes se han cerrado otras y a esta no lleva ninguna. */
      readonly otraVez: boolean;
    }
  | ({ readonly tipo: 'mira'; readonly hora: number } & Mirado)
  | {
      readonly tipo: 'cierra';
      readonly pagina: Pagina;
      readonly hora: number;
      readonly vuelve: Pagina | null;
    }
  | { readonly tipo: 'hay-abiertas' | 'no-hay-abiertas' | 'acabado' }
  | { readonly tipo: 'no-toca'; readonly toca: Pagina }
  | { readonly tipo: 'no-hay-enlace' | 'ya-mirado'; readonly de: Pagina; readonly a: Pagina }
  | { readonly tipo: 'quedan'; readonly pagina: Pagina };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

function abre(estado: Estado, pagina: Pagina): Paso {
  if (estado.pila.length > 0) return { estado, hecho: { tipo: 'hay-abiertas' } };
  const toca = siguienteRaiz(estado);
  if (toca === null) return { estado, hecho: { tipo: 'acabado' } };
  if (toca !== pagina) return { estado, hecho: { tipo: 'no-toca', toca } };
  const abierta = abrir(estado, pagina);
  return {
    estado: abierta,
    hecho: { tipo: 'abre', pagina, hora: abierta.hora, otraVez: estado.hora > 0 },
  };
}

function sigue(estado: Estado, a: Pagina): Paso {
  const de = estado.pila.at(-1);
  if (de === undefined) return { estado, hecho: { tipo: 'no-hay-abiertas' } };
  if (!estado.enlaces[de].includes(a)) return { estado, hecho: { tipo: 'no-hay-enlace', de, a } };
  if (!porMirar(estado, de).includes(a)) return { estado, hecho: { tipo: 'ya-mirado', de, a } };
  const visto = mirar(estado, de, a);
  const clase = visto.mirados.at(-1)?.clase ?? 'arbol';
  return { estado: visto, hecho: { tipo: 'mira', de, a, clase, hora: visto.hora } };
}

function vuelve(estado: Estado): Paso {
  const pagina = estado.pila.at(-1);
  if (pagina === undefined) return { estado, hecho: { tipo: 'no-hay-abiertas' } };
  if (porMirar(estado, pagina).length > 0) return { estado, hecho: { tipo: 'quedan', pagina } };
  const cerrada = cerrar(estado, pagina);
  return {
    estado: cerrada,
    hecho: { tipo: 'cierra', pagina, hora: cerrada.hora, vuelve: cerrada.pila.at(-1) ?? null },
  };
}

function aplicar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'abre':
      return abre(estado, accion.pagina);
    case 'sigue':
      return sigue(estado, accion.a);
    case 'vuelve':
      return vuelve(estado);
  }
}

/** Lo que se acaba de mirar, aunque la página a la que lleva se quede como estaba. */
const deLoQueSeMira = (hecho: Hecho): readonly string[] =>
  hecho.tipo === 'mira' ? [deEnlace(hecho.de, hecho.a), dePagina(hecho.a)] : [];

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado: ahora, hecho } = aplicar(estado, accion);
  const todas = piezas().flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
  const cambiadas = todas.filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  return {
    estado: ahora,
    sucesos: [{ ...hecho, piezas: [...new Set([...deLoQueSeMira(hecho), ...cambiadas])] }],
  };
}

function alternativas(estado: Estado): readonly Accion[] {
  const abierta = estado.pila.at(-1);
  if (abierta === undefined) {
    const raiz = siguienteRaiz(estado);
    return raiz === null ? [] : [{ tipo: 'abre', pagina: raiz }];
  }
  const quedan = porMirar(estado, abierta);
  return quedan.length === 0 ? [{ tipo: 'vuelve' }] : quedan.map((a) => ({ tipo: 'sigue', a }));
}

/** Entre qué horas ha estado abierta cada página. Las que siguen abiertas no tienen fin. */
const rayasDe = ({ entrada, salida }: Estado): readonly (readonly [number, number])[] =>
  PAGINAS.flatMap((pagina) => {
    const entra = entrada[pagina];
    return entra === null ? [] : [[entra, salida[pagina] ?? Infinity] as const];
  });

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-recorridos',
  iniciar: ({ enlaces, empieza }) => sinEmpezar(enlaces, empieza),
  reducir,
  alternativas,
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'dos rayas están una dentro de la otra o separadas, y nunca se cruzan a medias',
      seCumple: (estado) => {
        const rayas = rayasDe(estado);
        return rayas.every(([entra, sale]) =>
          rayas.every(([otra, suFin]) => otra <= entra || otra > sale || suFin <= sale),
        );
      },
    },
    {
      nombre: 'en la pila están las páginas abiertas, en el orden en que se abrieron',
      seCumple: ({ entrada, salida, pila }) => {
        const abiertas = PAGINAS.filter((pagina) => entrada[pagina] !== null && salida[pagina] === null);
        const horas = pila.map((pagina) => entrada[pagina] ?? 0);
        return (
          abiertas.length === pila.length &&
          pila.every((pagina) => abiertas.includes(pagina)) &&
          horas.every((hora, lugar) => lugar === 0 || hora > (horas[lugar - 1] ?? 0))
        );
      },
    },
    {
      nombre: 'una página solo se cierra cuando se han mirado todos sus enlaces',
      seCumple: (estado) =>
        PAGINAS.every((pagina) => estado.salida[pagina] === null || porMirar(estado, pagina).length === 0),
    },
    {
      nombre: 'a cada página se llega como mucho por un enlace del árbol',
      seCumple: ({ mirados }) => {
        const llegan = mirados.filter(({ clase }) => clase === 'arbol').map(({ a }) => a);
        return new Set(llegan).size === llegan.length;
      },
    },
  ],
};
