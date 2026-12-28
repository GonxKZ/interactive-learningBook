/** Unos criterios puestos en orden deciden, uno a uno, entre las dos salidas de cada decisión. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { DECISIONES, NOMBRE_DE_CRITERIO, NOMBRE_DE_LENGUAJE, QUE_PIDE, TODAS } from './disenos.ts';
import type { Aparte, Criterio, IdDecision, IdLenguaje, Lado } from './disenos.ts';

export interface Configuracion {
  /** Del que más pesa al que menos. */
  readonly orden: readonly Criterio[];
  readonly guion: readonly Accion[];
}

/** Lo que ha salido en una decisión y el criterio que la ha resuelto. */
export interface Resuelta {
  readonly cual: IdDecision;
  readonly sale: Lado;
  readonly por: Criterio;
}

export interface Estado {
  readonly orden: readonly Criterio[];
  readonly guion: readonly Accion[];
  readonly resueltas: readonly Resuelta[];
  readonly con: IdLenguaje | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'pesa'; readonly cual: IdDecision }
  | { readonly tipo: 'sube'; readonly criterio: Criterio }
  | { readonly tipo: 'compara'; readonly con: IdLenguaje };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'pesada'; readonly resuelta: Resuelta; readonly pierde: Criterio } & ConPiezas)
  | ({
      readonly tipo: 'sube';
      readonly criterio: Criterio;
      readonly puesto: number;
      readonly cambian: readonly IdDecision[];
    } & ConPiezas)
  | ({ readonly tipo: 'comparado'; readonly con: IdLenguaje; readonly cuenta: Cuenta } & ConPiezas)
  | { readonly tipo: 'no-hace-falta'; readonly porque: string };

export interface Cuenta {
  readonly iguales: readonly IdDecision[];
  readonly distintas: readonly IdDecision[];
  /** Las que ese lenguaje resuelve de otra manera. */
  readonly aparte: readonly IdDecision[];
}

const LADOS: readonly Lado[] = ['una', 'otra'];

/** Gana la salida que favorece al criterio que está más arriba. */
export function resolver(orden: readonly Criterio[], cual: IdDecision): Resuelta {
  const { opciones } = DECISIONES[cual];
  const sale = orden.indexOf(opciones.una.favorece) < orden.indexOf(opciones.otra.favorece) ? 'una' : 'otra';
  return { cual, sale, por: opciones[sale].favorece };
}

const contrario = (lado: Lado): Lado => (lado === 'una' ? 'otra' : 'una');

const esAparte = (toma: Lado | Aparte): toma is Aparte => typeof toma !== 'string';

export function contar(resueltas: readonly Resuelta[], con: IdLenguaje): Cuenta {
  const suya = ({ cual }: Resuelta): Lado | Aparte => DECISIONES[cual].toma[con];
  const ids = (lista: readonly Resuelta[]): readonly IdDecision[] => lista.map(({ cual }) => cual);
  return {
    iguales: ids(resueltas.filter((una) => suya(una) === una.sale)),
    distintas: ids(resueltas.filter((una) => !esAparte(suya(una)) && suya(una) !== una.sale)),
    aparte: ids(resueltas.filter((una) => esAparte(suya(una)))),
  };
}

export const DE_LENGUAJE: Readonly<Record<IdLenguaje, string>> = {
  c: 'C',
  pascal: 'Pascal',
  java: 'Java',
  python: 'Python',
};

const ORDINALES = ['primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo'] as const;
const puestoDe = (numero: number): string => ORDINALES[numero] ?? `${numero + 1}.º`;

export function enumerar(cosas: readonly string[]): string {
  const ultima = cosas.at(-1) ?? '';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} y ${ultima}`;
}

const enMinuscula = (texto: string): string => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`;
const nombre = (cual: IdDecision): string => enMinuscula(DECISIONES[cual].nombre);
const conComillas = (criterio: Criterio): string => `«${NOMBRE_DE_CRITERIO[criterio]}»`;

function piezaDeDecision(estado: Estado, cual: IdDecision): PiezaViva {
  const { nombre: titulo, pregunta, opciones, toma } = DECISIONES[cual];
  const id: IdPieza = `decisiones/${cual}`;
  const resuelta = estado.resueltas.find((una) => una.cual === cual);
  const partes = LADOS.map((lado): IdPieza => `${id}/${lado}`);
  const base = { id, padre: 'decisiones', nombre: titulo, partes };
  if (resuelta === undefined) return { ...base, valor: 'sin decidir', explicacion: pregunta, relaciones: [] };
  const { sale, por } = resuelta;
  const suya = estado.con === null ? null : toma[estado.con];
  const quien = estado.con === null ? '' : DE_LENGUAJE[estado.con];
  const comparada =
    suya === null
      ? ''
      : esAparte(suya)
        ? ` ${quien} va por otro lado, porque ${suya.aparte}.`
        : suya === sale
          ? ` ${quien} hace lo mismo.`
          : ` En ${quien} ${opciones[suya].que}.`;
  return {
    ...base,
    valor: `${opciones[sale].que}${suya === null || esAparte(suya) ? '' : suya === sale ? `, como en ${quien}` : `, al revés que en ${quien}`}`,
    explicacion: `Lo decide ${conComillas(por)}, que está por encima de ${conComillas(opciones[contrario(sale)].favorece)}.${comparada}`,
    relaciones: [
      { tipo: 'necesita', hacia: `criterios/${por}`, explicacion: 'Es el criterio que la ha resuelto.' },
    ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo, cual, lado] = id.split('/');
  if (grupo === 'criterios' && cual !== undefined && lado === undefined) {
    const criterio = estado.orden.find((uno) => uno === cual);
    if (criterio === undefined) return null;
    const decide = estado.resueltas.filter(({ por }) => por === criterio);
    return {
      id,
      padre: 'criterios',
      nombre: `${NOMBRE_DE_CRITERIO[criterio].charAt(0).toUpperCase()}${NOMBRE_DE_CRITERIO[criterio].slice(1)}`,
      valor: `${puestoDe(estado.orden.indexOf(criterio))} puesto, ${decide.length === 0 ? 'no decide nada' : `decide ${decide.length}`}`,
      explicacion: QUE_PIDE[criterio],
      partes: [],
      relaciones: [],
    };
  }
  if (grupo === 'decisiones' && cual !== undefined) {
    const decision = TODAS.find((una) => una === cual);
    if (decision === undefined) return null;
    if (lado === undefined) return piezaDeDecision(estado, decision);
    const elegido = LADOS.find((uno) => uno === lado);
    if (elegido === undefined) return null;
    const { que, favorece, porque } = DECISIONES[decision].opciones[elegido];
    const resuelta = estado.resueltas.find((una) => una.cual === decision);
    return {
      id,
      padre: `decisiones/${decision}`,
      nombre: `${que.charAt(0).toUpperCase()}${que.slice(1)}`,
      valor:
        resuelta === undefined ? 'por decidir' : resuelta.sale === elegido ? 'sale esta' : 'se queda fuera',
      explicacion: `${porque} A favor está ${conComillas(favorece)}.`,
      partes: [],
      relaciones: [],
    };
  }
  switch (id) {
    case 'criterios':
      return {
        id,
        padre: null,
        nombre: 'Los criterios, en orden',
        valor: estado.orden[0] === undefined ? 'ninguno' : `primero, ${NOMBRE_DE_CRITERIO[estado.orden[0]]}`,
        explicacion:
          'De arriba abajo, del que más pesa al que menos. El de abajo no cuenta mientras uno de más arriba tenga algo que decir.',
        partes: estado.orden.map((uno): IdPieza => `criterios/${uno}`),
        relaciones: [
          { tipo: 'controla', hacia: 'decisiones', explicacion: 'Su orden dice qué salida se toma.' },
        ],
      };
    case 'decisiones':
      return {
        id,
        padre: null,
        nombre: 'Las decisiones',
        valor: `${estado.resueltas.length} de ${TODAS.length} resueltas`,
        explicacion: 'Cada una tiene dos salidas, y cada salida ayuda a un criterio distinto.',
        partes: TODAS.map((una): IdPieza => `decisiones/${una}`),
        relaciones: [],
      };
    case 'parecido': {
      if (estado.con === null)
        return {
          id,
          padre: null,
          nombre: 'Un lenguaje de verdad',
          valor: 'ninguno todavía',
          explicacion: 'Elige uno para ver en qué se parece a lo que ha salido.',
          partes: [],
          relaciones: [],
        };
      const { iguales, distintas, aparte } = contar(estado.resueltas, estado.con);
      const fuera =
        aparte.length === 0 ? '' : ` En ${enumerar(aparte.map(nombre))} no toma ninguna de las dos salidas.`;
      return {
        id,
        padre: null,
        nombre: `Comparado con ${NOMBRE_DE_LENGUAJE[estado.con]}`,
        valor: `igual en ${iguales.length} de ${iguales.length + distintas.length}`,
        explicacion: `${distintas.length === 0 ? 'No se separa en ninguna.' : `Se separa en ${enumerar(distintas.map(nombre))}.`}${fuera}`,
        partes: [],
        relaciones: [
          { tipo: 'describe', hacia: 'decisiones', explicacion: 'Pone al lado lo que hizo ese lenguaje.' },
        ],
      };
    }
    default:
      return null;
  }
}

const RAICES = ['criterios', 'decisiones', 'parecido'] as const;

const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return RAICES.flatMap(con);
};

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

const quieto = (estado: Estado, porque: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-hace-falta', porque }],
});

function pesar(estado: Estado, cual: IdDecision): Transicion<Estado, Suceso> {
  if (estado.resueltas.some((una) => una.cual === cual))
    return quieto(
      estado,
      `Ya está decidido. Cambia el orden de los criterios si quieres que salga otra cosa.`,
    );
  const resuelta = resolver(estado.orden, cual);
  const siguiente = { ...estado, resueltas: [...estado.resueltas, resuelta] };
  const pierde = DECISIONES[cual].opciones[contrario(resuelta.sale)].favorece;
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'pesada', resuelta, pierde, piezas: cambiadas(estado, siguiente) }],
  };
}

function subir(estado: Estado, criterio: Criterio): Transicion<Estado, Suceso> {
  const puesto = estado.orden.indexOf(criterio);
  if (puesto <= 0) return quieto(estado, `Ya está el primero ${conComillas(criterio)}.`);
  const orden = estado.orden.toSpliced(puesto, 1).toSpliced(puesto - 1, 0, criterio);
  const resueltas = estado.resueltas.map(({ cual }) => resolver(orden, cual));
  const cambian = resueltas
    .filter(({ sale }, indice) => sale !== estado.resueltas[indice]?.sale)
    .map(({ cual }) => cual);
  const siguiente = { ...estado, orden, resueltas };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'sube', criterio, puesto: puesto - 1, cambian, piezas: cambiadas(estado, siguiente) }],
  };
}

function comparar(estado: Estado, con: IdLenguaje): Transicion<Estado, Suceso> {
  if (estado.con === con) return quieto(estado, `Ya se está comparando con ${NOMBRE_DE_LENGUAJE[con]}.`);
  const siguiente = { ...estado, con };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'comparado',
        con,
        cuenta: contar(estado.resueltas, con),
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'sigue': {
      const [primera, ...guion] = estado.guion;
      return primera === undefined
        ? quieto(estado, 'La historia acaba aquí. Mueve tú los criterios.')
        : reducir({ ...estado, guion }, primera);
    }
    case 'pesa':
      return pesar(estado, accion.cual);
    case 'sube':
      return subir(estado, accion.criterio);
    case 'compara':
      return comparar(estado, accion.con);
  }
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'sigue': {
      const [primera] = estado.guion;
      return primera === undefined ? 'No queda nada en la lista' : describir(primera, estado);
    }
    case 'pesa':
      return `Decide ${nombre(accion.cual)}`;
    case 'sube':
      return `Sube un puesto ${conComillas(accion.criterio)}`;
    case 'compara':
      return `Compara con ${NOMBRE_DE_LENGUAJE[accion.con]}`;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-balanza-de-disenos',
  iniciar: ({ orden, guion }) => ({ orden, guion, resueltas: [], con: null }),
  reducir,
  siguiente: ({ guion }) => (guion.length === 0 ? null : { tipo: 'sigue' }),
  describir,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'pesada': {
        const { resuelta, pierde, piezas } = suceso;
        const { nombre: titulo, opciones } = DECISIONES[resuelta.cual];
        return {
          texto: `${titulo}. Sale que ${opciones[resuelta.sale].que}. Gana ${conComillas(resuelta.por)}, que está por encima de ${conComillas(pierde)}.`,
          piezas,
        };
      }
      case 'sube': {
        const { criterio, puesto, cambian, piezas } = suceso;
        return {
          texto: `Sube al ${puestoDe(puesto)} puesto ${conComillas(criterio)}. ${cambian.length === 0 ? 'No cambia ninguna decisión.' : `Sale otra cosa en ${enumerar(cambian.map(nombre))}.`}`,
          piezas,
        };
      }
      case 'comparado': {
        const { con, cuenta, piezas } = suceso;
        const { iguales, distintas } = cuenta;
        return {
          texto: `Lo que ha salido coincide con ${NOMBRE_DE_LENGUAJE[con]} en ${iguales.length} de ${iguales.length + distintas.length}.`,
          piezas,
        };
      }
      case 'no-hace-falta':
        return { texto: suceso.porque };
    }
  },
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'cada decisión sale por el lado que ayuda al criterio que está más arriba de los dos',
      seCumple: ({ orden, resueltas }) =>
        resueltas.every(({ cual, sale, por }) => {
          const { opciones } = DECISIONES[cual];
          return (
            opciones[sale].favorece === por &&
            orden.indexOf(por) < orden.indexOf(opciones[contrario(sale)].favorece)
          );
        }),
    },
    {
      nombre: 'ningún criterio está dos veces y ninguna decisión se toma dos veces',
      seCumple: ({ orden, resueltas }) =>
        new Set(orden).size === orden.length &&
        new Set(resueltas.map(({ cual }) => cual)).size === resueltas.length,
    },
  ],
};
