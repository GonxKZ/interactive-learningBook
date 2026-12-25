/** La ruta hasta un capítulo: lo que pide, lo que piden esos, y así hasta que no queda ninguno por mirar. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CAPITULOS } from './capitulos.ts';
import type { Capitulo } from './capitulos.ts';

export interface Configuracion {
  readonly destino: string;
  /** Los que ya se han leído. No se piden, ni tampoco lo que haya antes de ellos. */
  readonly leidos: readonly string[];
}

export interface Estado extends Configuracion {
  /** Los que hay que leer, en el orden en que han ido saliendo. */
  readonly ruta: readonly string[];
  /** Los que aún no se ha mirado qué piden. */
  readonly pendientes: readonly string[];
}

export type Accion =
  | { readonly tipo: 'mira' }
  | { readonly tipo: 'ya-leido'; readonly capitulo: string }
  | { readonly tipo: 'va-a'; readonly capitulo: string };

export type Suceso = (
  | {
      readonly tipo: 'pide';
      readonly capitulo: string;
      readonly nuevos: readonly string[];
      readonly estaban: number;
    }
  | { readonly tipo: 'completa'; readonly cuantos: number; readonly primero: string | null }
  | { readonly tipo: 'recalcula'; readonly capitulo: string; readonly motivo: 'leido' | 'destino' }
  | { readonly tipo: 'no-procede' }
) & { readonly piezas: readonly IdPieza[] };

const porId = new Map(CAPITULOS.map((capitulo) => [capitulo.id, capitulo]));
const lugar = new Map(CAPITULOS.map(({ id }, posicion) => [id, posicion]));
const titulo = (id: string): string => porId.get(id)?.titulo ?? id;
const antesDe = (id: string): readonly string[] => porId.get(id)?.antes ?? [];

/** En el orden del libro, que siempre pone cada capítulo detrás de los que pide. */
export const enOrden = (ids: readonly string[]): readonly string[] =>
  ids.toSorted((a, b) => (lugar.get(a) ?? 0) - (lugar.get(b) ?? 0));

const empezar = ({ destino, leidos }: Configuracion): Estado => ({
  destino,
  leidos,
  ruta: [],
  pendientes: porId.has(destino) && !leidos.includes(destino) ? [destino] : [],
});

const RAICES = ['destino', 'pendientes', 'ruta', 'leidos'] as const;
const cuenta = (cuantos: number): string => `${cuantos} ${cuantos === 1 ? 'capítulo' : 'capítulos'}`;

function piezaDeCapitulo(estado: Estado, { id, volumen, numero, antes }: Capitulo): PiezaViva {
  const piden = estado.ruta.filter((otro) => antesDe(otro).includes(id));
  return {
    id: `ruta/${id}`,
    padre: 'ruta',
    nombre: titulo(id),
    valor: estado.pendientes.includes(id) ? 'sin mirar' : `pide ${antes.length}`,
    explicacion: `Es el capítulo ${volumen}·${numero}. ${
      antes.length === 0
        ? 'No pide nada.'
        : `Antes conviene haber leído ${antes.map((otro) => `«${titulo(otro)}»`).join(' y ')}.`
    }`,
    partes: [],
    relaciones: [
      ...piden.map(
        (otro) =>
          ({
            tipo: 'precede',
            hacia: `ruta/${otro}`,
            explicacion: `«${titulo(otro)}» lo pide.`,
          }) as const,
      ),
      ...(antesDe(estado.destino).includes(id)
        ? [{ tipo: 'precede', hacia: 'destino', explicacion: 'Lo pide el capítulo al que vas.' } as const]
        : []),
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { destino, leidos, ruta, pendientes } = estado;
  const base = { id, padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'destino':
      return {
        ...base,
        nombre: 'Adónde vas',
        valor: titulo(destino),
        explicacion: 'Se empieza por él y se va hacia atrás.',
      };
    case 'pendientes':
      return {
        ...base,
        nombre: 'Sin mirar',
        valor: pendientes.length === 0 ? 'ninguno' : cuenta(pendientes.length),
        explicacion:
          pendientes.length === 0
            ? 'Ya se sabe qué pide cada uno.'
            : `Falta ver qué piden. El siguiente es «${titulo(pendientes[0] ?? '')}».`,
        relaciones: [{ tipo: 'alimenta', hacia: 'ruta', explicacion: 'Lo que pidan se añade a la ruta.' }],
      };
    case 'ruta':
      return {
        ...base,
        nombre: 'Lo que hay que leer antes',
        valor: ruta.length === 0 ? 'nada' : cuenta(ruta.length),
        explicacion: 'Están en el orden del libro, y cada uno va detrás de los que pide.',
        partes: enOrden(ruta).map((capitulo): IdPieza => `ruta/${capitulo}`),
        relaciones: [{ tipo: 'precede', hacia: 'destino', explicacion: 'Es el camino hasta él.' }],
      };
    case 'leidos':
      return {
        ...base,
        nombre: 'Lo que ya has leído',
        valor: leidos.length === 0 ? 'nada' : cuenta(leidos.length),
        explicacion: 'De aquí hacia atrás no se mira. Si leíste uno, leíste también lo que pedía.',
      };
    default: {
      const capitulo = porId.get(id.replace('ruta/', ''));
      return capitulo !== undefined && id.startsWith('ruta/') && ruta.includes(capitulo.id)
        ? piezaDeCapitulo(estado, capitulo)
        : null;
    }
  }
}

const todas = (estado: Estado): readonly IdPieza[] => [
  ...RAICES,
  ...estado.ruta.map((capitulo): IdPieza => `ruta/${capitulo}`),
];
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(ahora), ...todas(antes)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function mirar(antes: Estado): Transicion<Estado, Suceso> {
  const [capitulo, ...resto] = antes.pendientes;
  if (capitulo === undefined) return { estado: antes, sucesos: [{ tipo: 'no-procede', piezas: ['ruta'] }] };
  const pide = antesDe(capitulo);
  const nuevos = pide.filter((id) => !antes.ruta.includes(id) && !antes.leidos.includes(id));
  const estado: Estado = {
    ...antes,
    ruta: [...antes.ruta, ...nuevos],
    pendientes: [...resto, ...nuevos],
  };
  const piezas = cambiadas(antes, estado);
  const sucesos: Suceso[] = [
    { tipo: 'pide', capitulo, nuevos, estaban: pide.length - nuevos.length, piezas },
  ];
  if (estado.pendientes.length === 0)
    sucesos.push({
      tipo: 'completa',
      cuantos: estado.ruta.length,
      primero: enOrden(estado.ruta)[0] ?? null,
      piezas: ['ruta'],
    });
  return { estado, sucesos };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'mira') return mirar(estado);
  const { capitulo } = accion;
  const { destino, leidos } = estado;
  const procede = porId.has(capitulo) && capitulo !== destino && !leidos.includes(capitulo);
  if (!procede) return { estado, sucesos: [{ tipo: 'no-procede', piezas: ['ruta'] }] };
  const nuevo =
    accion.tipo === 'va-a'
      ? empezar({ destino: capitulo, leidos })
      : empezar({ destino, leidos: [...leidos, capitulo] });
  const motivo = accion.tipo === 'va-a' ? 'destino' : 'leido';
  return {
    estado: nuevo,
    sucesos: [{ tipo: 'recalcula', capitulo, motivo, piezas: cambiadas(estado, nuevo) }],
  };
}

function describir(accion: Accion, { pendientes }: Estado): string {
  if (accion.tipo === 'va-a') return `Ve a «${titulo(accion.capitulo)}»`;
  if (accion.tipo === 'ya-leido') return `Marca «${titulo(accion.capitulo)}» como leído`;
  const [siguiente] = pendientes;
  return siguiente === undefined ? 'No queda ninguno por mirar' : `Mira qué pide «${titulo(siguiente)}»`;
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'pide': {
      const { capitulo, nuevos, estaban } = suceso;
      const lista = nuevos.map((id) => `«${titulo(id)}»`).join(' y ');
      if (nuevos.length === 0)
        return estaban === 0
          ? `«${titulo(capitulo)}» no pide nada.`
          : `Lo que pide «${titulo(capitulo)}» ya está en la ruta o lo has leído.`;
      return `«${titulo(capitulo)}» pide ${lista}${estaban === 0 ? '' : `, y ${estaban === 1 ? 'otro que' : 'otros que'} ya no hace falta añadir`}.`;
    }
    case 'completa':
      return suceso.primero === null
        ? 'Puedes leerlo ya.'
        : `Son ${cuenta(suceso.cuantos)}. Se empieza por «${titulo(suceso.primero)}».`;
    case 'recalcula':
      return suceso.motivo === 'leido'
        ? `«${titulo(suceso.capitulo)}» ya está leído. Se vuelve a mirar desde el final.`
        : `Ahora vas a «${titulo(suceso.capitulo)}». Se vuelve a mirar desde el final.`;
    case 'no-procede':
      return 'Eso no cambia la ruta.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-ruta-hasta-un-capitulo',
  iniciar: empezar,
  reducir,
  siguiente: ({ pendientes }) => (pendientes.length === 0 ? null : { tipo: 'mira' }),
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'ningún capítulo sale dos veces',
      seCumple: ({ ruta }) => new Set(ruta).size === ruta.length,
    },
    {
      nombre: 'lo que pide un capítulo ya mirado está en la ruta o se ha leído',
      seCumple: ({ ruta, pendientes, leidos }) =>
        ruta
          .filter((id) => !pendientes.includes(id))
          .every((id) => antesDe(id).every((otro) => ruta.includes(otro) || leidos.includes(otro))),
    },
    {
      nombre: 'en el orden del libro, cada uno va detrás de los que pide',
      seCumple: ({ ruta }) => {
        const orden = enOrden(ruta);
        return orden.every((id, posicion) =>
          antesDe(id).every((otro) => !orden.includes(otro) || orden.indexOf(otro) < posicion),
        );
      },
    },
    {
      nombre: 'lo que queda por mirar es el destino o está en la ruta',
      seCumple: ({ pendientes, ruta, destino }) =>
        pendientes.every((id) => id === destino || ruta.includes(id)),
    },
  ],
};
