/** El análisis de niveles, paso a paso: primero se lee la fórmula y después se quita lo que sobra. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { EMPEZAR, escribirDefinicion, esFormula, leer, noSeGuardan, quitarUna, trocear } from './niveles.ts';
import type { Definicion, Lectura, Nivel, Trozo } from './niveles.ts';

export interface Configuracion {
  readonly formula: string;
}

export interface Estado {
  readonly formula: string;
  /** Vacíos si lo que hay escrito no es una fórmula. */
  readonly trozos: readonly Trozo[];
  readonly leidos: number;
  readonly lectura: Lectura;
  readonly fase: 'lee' | 'limpia' | 'lista';
}

export interface Accion {
  readonly tipo: 'sigue';
}

export type Suceso =
  | {
      readonly tipo: 'lee';
      readonly trozo: string;
      readonly nuevas: readonly number[];
      readonly acaba: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'quita';
      readonly u: number;
      readonly por: string | null;
      readonly acaba: boolean;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'ya-esta' | 'no-es-formula' };

export const LARGO = 40;

const nombreDe = (que: string | number): string => (typeof que === 'number' ? `u${que}` : que);
const enCodigo = (texto: string): string => `\`${texto}\``;
const enLista = (cosas: readonly string[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

const QUE_COMBINA: Readonly<Record<Nivel, string>> = {
  suma: 'Combina términos, con sumas y restas.',
  producto: 'Combina factores, con productos y divisiones.',
  potencia: 'Combina potencias.',
};

const definicionDe = ({ lectura }: Estado, u: number): Definicion | undefined =>
  lectura.definiciones.find((definicion) => definicion.u === u);

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { formula, trozos, leidos, lectura, fase } = estado;
  const { definiciones } = lectura;
  if (id === 'formula')
    return {
      id,
      padre: null,
      nombre: 'La fórmula',
      valor: formula === '' ? 'nada' : enCodigo(formula),
      explicacion:
        trozos.length === 0
          ? 'Así escrita no es una fórmula de FORTRAN.'
          : `Se lee una sola vez, de izquierda a derecha. Van ${leidos} trozos de ${trozos.length}.`,
      cifras: [{ nombre: 'trozos leídos', valor: String(leidos), categoria: 'ilustracion' }],
      partes: [],
      relaciones: [{ tipo: 'transforma', hacia: 'definiciones', explicacion: 'Cada paréntesis abre una.' }],
    };
  if (id === 'definiciones')
    return {
      id,
      padre: null,
      nombre: 'Las cantidades',
      valor: String(definiciones.length),
      explicacion: 'Una línea por cantidad. Leídas de abajo arriba son el orden en el que hay que calcular.',
      partes: definiciones.map(({ u }): IdPieza => `definiciones/u${u}`),
      relaciones: [],
    };
  const u = /^definiciones\/u(0|[1-9]\d*)$/u.exec(id)?.[1];
  const definicion = u === undefined ? undefined : definicionDe(estado, Number(u));
  if (definicion === undefined) return null;
  const enElAcumulador = fase === 'lista' && noSeGuardan(definiciones).includes(definicion.u);
  const escrita = escribirDefinicion(definicion);
  const { operandos, nivel } = definicion;
  return {
    id,
    padre: 'definiciones',
    nombre: `Cantidad u${definicion.u}`,
    valor: escrita === '' ? 'por escribir' : enCodigo(escrita),
    explicacion: [
      definicion.u === 0 ? 'Es la fórmula entera.' : QUE_COMBINA[nivel],
      lectura.abiertas.includes(definicion.u) && fase === 'lee' ? ' Está a medias.' : '',
      enElAcumulador
        ? ' No hay que guardarla, porque se acaba de calcular cuando la suma de encima la pide.'
        : '',
    ].join(''),
    cifras: [
      {
        nombre: 'hay que guardarla',
        valor: fase !== 'lista' ? 'no se sabe' : definicion.u === 0 || enElAcumulador ? 'no' : 'puede que sí',
        categoria: 'ilustracion',
      },
    ],
    partes: [],
    relaciones: operandos.flatMap(({ que }) =>
      typeof que === 'number'
        ? [
            {
              tipo: 'necesita' as const,
              hacia: `definiciones/u${que}` as const,
              explicacion: 'Hay que calcularla antes.',
            },
          ]
        : [],
    ),
  };
}

const todas = ({ lectura }: Estado): readonly IdPieza[] => [
  'formula',
  'definiciones',
  ...lectura.definiciones.map(({ u }): IdPieza => `definiciones/u${u}`),
];
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

const faseDespuesDe = (definiciones: readonly Definicion[]): 'limpia' | 'lista' =>
  quitarUna(definiciones) === null ? 'lista' : 'limpia';

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { trozos, leidos, lectura, fase } = estado;
  if (trozos.length === 0) return { estado, sucesos: [{ tipo: 'no-es-formula' }] };
  if (fase === 'lee') {
    const leida = leer(lectura, trozos, leidos);
    const acaba = leidos + 1 === trozos.length;
    const siguiente: Estado = {
      ...estado,
      leidos: leidos + 1,
      lectura: leida,
      fase: acaba ? faseDespuesDe(leida.definiciones) : 'lee',
    };
    const nuevas = leida.definiciones.slice(lectura.definiciones.length).map(({ u }) => u);
    return {
      estado: siguiente,
      sucesos: [
        {
          tipo: 'lee',
          trozo: trozos[leidos]?.texto ?? '',
          nuevas,
          acaba,
          piezas: cambiadas(estado, siguiente),
        },
      ],
    };
  }
  const paso = fase === 'limpia' ? quitarUna(lectura.definiciones) : null;
  if (paso === null) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const { quitada, por, quedan } = paso;
  const despues = faseDespuesDe(quedan);
  const siguiente: Estado = { ...estado, lectura: { ...lectura, definiciones: quedan }, fase: despues };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'quita',
        u: quitada,
        por: por === null ? null : enCodigo(nombreDe(por)),
        acaba: despues === 'lista',
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-analisis-de-niveles-fortran',
  iniciar: ({ formula }) => {
    // Sin los dos signos que el libro lee como marcas de su propio texto.
    const escrita = formula.replaceAll(/[`\\]/gu, '').slice(0, LARGO);
    const trozos = trocear(escrita);
    const vale = trozos !== null && esFormula(trozos);
    return {
      formula: escrita,
      trozos: vale ? trozos : [],
      leidos: 0,
      lectura: EMPEZAR,
      fase: vale ? 'lee' : 'lista',
    };
  },
  reducir: seguir,
  siguiente: ({ fase }) => (fase === 'lista' ? null : { tipo: 'sigue' }),
  describir: (_, { fase, trozos, leidos, lectura }) => {
    if (fase === 'lee') return `Lee ${enCodigo(trozos[leidos]?.texto ?? '')}`;
    const quitada = fase === 'limpia' ? quitarUna(lectura.definiciones)?.quitada : undefined;
    return quitada === undefined ? 'No queda nada por hacer' : `Quita u${quitada}`;
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'lee': {
        const nuevas = enLista(suceso.nuevas.map((u) => `u${u}`));
        const abre =
          suceso.nuevas.length === 0
            ? ''
            : ` ${suceso.nuevas.length === 1 ? 'Se abre un paréntesis, y con él' : `Se abren ${suceso.nuevas.length} paréntesis, y con ellos`} ${nuevas}.`;
        return {
          texto: `Lee ${enCodigo(suceso.trozo)}.${abre}${suceso.acaba ? ' La fórmula se ha acabado.' : ''}`,
          piezas: suceso.piezas,
        };
      }
      case 'quita':
        return {
          texto: `${suceso.por === null ? `La cantidad u0 no hacía más que copiar a u${suceso.u}. Se queda con su cuenta, y u${suceso.u} se quita.` : `La cantidad u${suceso.u} no combina nada. Donde ponía u${suceso.u} se pone ${suceso.por}.`}${suceso.acaba ? ' Ya no sobra ninguna.' : ''}`,
          piezas: suceso.piezas,
        };
      case 'ya-esta':
        return { texto: 'Las cantidades que quedan combinan todas algo.' };
      case 'no-es-formula':
        return {
          texto: 'Esto no es una fórmula. Hacen falta nombres en mayúsculas, signos y paréntesis casados.',
        };
    }
  },
  piezas: () => ['formula', 'definiciones'],
  examinar,
  invariantes: [
    {
      nombre: 'cada cantidad se apoya solo en otras que se definieron después',
      seCumple: ({ lectura: { definiciones } }) =>
        definiciones.every(({ u, operandos }) =>
          operandos.every(({ que }) => typeof que === 'string' || que > u),
        ),
    },
    {
      nombre: 'al acabar, todas las cantidades combinan algo',
      seCumple: ({ fase, lectura: { definiciones } }) => fase !== 'lista' || quitarUna(definiciones) === null,
    },
  ],
};
