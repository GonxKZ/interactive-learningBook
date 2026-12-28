/**
 * Dos médicos que quieren librar la misma noche. Cada transacción lee de la foto que se hizo al empezar, y lo que escribe
 * no lo ve nadie hasta que confirma. Sigue las reglas de `Instantanea` y de `InstantaneaSerializable`, del capítulo.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar } from './piezas.ts';

export type Medico = 'alba' | 'bruno';
export type Puesto = 'de guardia' | 'libre';
export type Cuadro = Readonly<Record<Medico, Puesto>>;
/** Solo la foto, o la foto y las flechas de quien no ha visto lo que ha escrito otro. */
export type Protocolo = 'foto' | 'flechas';

export const MEDICOS = ['alba', 'bruno'] as const;
export const COMO: Readonly<Record<Medico, string>> = { alba: 'Alba', bruno: 'Bruno' };
export const otro = (quien: Medico): Medico => (quien === 'alba' ? 'bruno' : 'alba');

export interface Configuracion {
  readonly protocolo: Protocolo;
  /** Quién va dando los pasos si el lector no elige. */
  readonly orden: readonly Medico[];
}

export interface Transaccion {
  /** Cómo estaba el cuadro cuando empezó, y en qué momento. `null` si no ha empezado. */
  readonly foto: { readonly cuadro: Cuadro; readonly momento: number } | null;
  /** Las filas que ha leído. */
  readonly leidas: readonly Medico[];
  readonly escribe: boolean;
  readonly acaba:
    { readonly como: 'confirma'; readonly momento: number } | { readonly como: 'aborta' } | null;
}

export interface Estado extends Configuracion {
  /** Lo que está confirmado. */
  readonly cuadro: Cuadro;
  /** Cuántas han confirmado. */
  readonly reloj: number;
  readonly transacciones: Readonly<Record<Medico, Transaccion>>;
  /**
   * Quien no ha visto lo que escribía el otro. Tendría que ir antes que él. Si alguien aborta por ellas, las dos siguen
   * aquí hasta el paso siguiente, para que se vea por qué ha sido.
   */
  readonly noVieron: readonly Medico[];
}

export interface Accion {
  readonly tipo: 'seguir';
  readonly quien: Medico;
}

export type Paso = 'leer-la-suya' | 'leer-la-otra' | 'apuntarse' | 'confirmar';

export type Suceso =
  | {
      readonly tipo: 'lee';
      readonly quien: Medico;
      readonly fila: Medico;
      readonly ve: Puesto;
      readonly hay: Puesto;
      readonly flecha: boolean;
    }
  | { readonly tipo: 'escribe'; readonly quien: Medico; readonly flecha: boolean }
  | { readonly tipo: 'aborta'; readonly quien: Medico }
  | {
      readonly tipo: 'confirma';
      readonly quien: Medico;
      readonly libra: boolean;
      readonly quedan: number;
    }
  | { readonly tipo: 'ya-esta'; readonly quien: Medico };

/** Lo que le toca hacer. `null` si ha acabado. Si ve que el otro libra, no se apunta. */
export function pasoDe({ transacciones }: Pick<Estado, 'transacciones'>, quien: Medico): Paso | null {
  const { foto, leidas, escribe, acaba } = transacciones[quien];
  if (acaba !== null) return null;
  if (leidas.length === 0) return 'leer-la-suya';
  if (leidas.length === 1) return 'leer-la-otra';
  const puede = foto?.cuadro.alba === 'de guardia' && foto.cuadro.bruno === 'de guardia';
  return puede && !escribe ? 'apuntarse' : 'confirmar';
}

export const deGuardia = (cuadro: Cuadro): number =>
  MEDICOS.filter((quien) => cuadro[quien] === 'de guardia').length;

/** Si ninguna había confirmado cuando empezó la otra. */
function aLaVez({ transacciones }: Estado, una: Medico, otra: Medico): boolean {
  const acaboAntes = (de: Medico, que: Medico): boolean => {
    const { acaba } = transacciones[de];
    const { foto } = transacciones[que];
    return acaba?.como === 'confirma' && foto !== null && acaba.momento <= foto.momento;
  };
  return !acaboAntes(una, otra) && !acaboAntes(otra, una);
}

const cambiar = (estado: Estado, quien: Medico, suya: Partial<Transaccion>): Estado => ({
  ...estado,
  transacciones: { ...estado.transacciones, [quien]: { ...estado.transacciones[quien], ...suya } },
});

/** Apunta que uno no ha visto lo que escribe el otro, si han coincidido. */
const apuntar = (estado: Estado, lector: Medico): Estado =>
  aLaVez(estado, lector, otro(lector)) && !estado.noVieron.includes(lector)
    ? { ...estado, noVieron: [...estado.noVieron, lector] }
    : estado;

/** Con dos, una flecha en cada sentido ya es una que llega y otra que sale. */
const hayQueAbortar = ({ protocolo, noVieron }: Estado): boolean =>
  protocolo === 'flechas' && noVieron.length === MEDICOS.length;

export const haAbortado = ({ transacciones }: Estado, quien: Medico): boolean =>
  transacciones[quien].acaba?.como === 'aborta';

/** Las flechas de una transacción abortada ya no cuentan. */
const olvidar = (estado: Estado): Estado =>
  MEDICOS.some((quien) => haAbortado(estado, quien)) ? { ...estado, noVieron: [] } : estado;

interface Vuelta {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function leer(estado: Estado, quien: Medico, fila: Medico): Vuelta {
  const antes = estado.transacciones[quien];
  const foto = antes.foto ?? { cuadro: estado.cuadro, momento: estado.reloj };
  const leido = cambiar(estado, quien, { foto, leidas: [...antes.leidas, fila] });
  const ahora = fila !== quien && estado.transacciones[fila].escribe ? apuntar(leido, quien) : leido;
  return {
    estado: ahora,
    sucesos: [
      {
        tipo: 'lee',
        quien,
        fila,
        ve: foto.cuadro[fila],
        hay: estado.cuadro[fila],
        flecha: ahora !== leido,
      },
    ],
  };
}

function escribir(estado: Estado, quien: Medico): Vuelta {
  const escrito = cambiar(estado, quien, { escribe: true });
  const ahora = estado.transacciones[otro(quien)].leidas.includes(quien)
    ? apuntar(escrito, otro(quien))
    : escrito;
  const hecho: Suceso = { tipo: 'escribe', quien, flecha: ahora !== escrito };
  // Los dos leen las dos filas antes de escribir, así que la segunda flecha sale siempre aquí.
  return hayQueAbortar(ahora)
    ? {
        estado: cambiar(ahora, quien, { escribe: false, acaba: { como: 'aborta' } }),
        sucesos: [hecho, { tipo: 'aborta', quien }],
      }
    : { estado: ahora, sucesos: [hecho] };
}

function confirmar(estado: Estado, quien: Medico): Vuelta {
  const libra = estado.transacciones[quien].escribe;
  const momento = estado.reloj + 1;
  const cuadro: Cuadro = libra ? { ...estado.cuadro, [quien]: 'libre' } : estado.cuadro;
  return {
    estado: {
      ...cambiar(estado, quien, { acaba: { como: 'confirma', momento } }),
      cuadro,
      reloj: momento,
    },
    sucesos: [{ tipo: 'confirma', quien, libra, quedan: deGuardia(cuadro) }],
  };
}

export const QUE_LE_TOCA: Readonly<Record<Paso, (quien: Medico) => string>> = {
  'leer-la-suya': () => 'lee su fila',
  'leer-la-otra': (quien) => `lee la fila de ${COMO[otro(quien)]}`,
  apuntarse: () => 'escribe que libra',
  confirmar: () => 'confirma',
};

/** Cuántos pasos ha dado ya, para seguir el orden previsto aunque el lector haya elegido otro. */
const dados = ({ leidas, escribe, acaba }: Transaccion): number =>
  leidas.length + (escribe ? 1 : 0) + (acaba === null ? 0 : 1);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-medicos-de-guardia',
  iniciar: ({ protocolo, orden }) => {
    const nueva: Transaccion = { foto: null, leidas: [], escribe: false, acaba: null };
    return {
      protocolo,
      orden,
      cuadro: { alba: 'de guardia', bruno: 'de guardia' },
      reloj: 0,
      transacciones: { alba: nueva, bruno: nueva },
      noVieron: [],
    };
  },
  reducir: (antes, { quien }) => {
    const estado = olvidar(antes);
    switch (pasoDe(estado, quien)) {
      case 'leer-la-suya':
        return leer(estado, quien, quien);
      case 'leer-la-otra':
        return leer(estado, quien, otro(quien));
      case 'apuntarse':
        return escribir(estado, quien);
      case 'confirmar':
        return confirmar(estado, quien);
      case null:
        return { estado: antes, sucesos: [{ tipo: 'ya-esta', quien }] };
    }
  },
  siguiente: (estado) => {
    const yaDados = { alba: dados(estado.transacciones.alba), bruno: dados(estado.transacciones.bruno) };
    const previsto = estado.orden.find((quien, lugar) => {
      const suyos = estado.orden.slice(0, lugar).filter((cual) => cual === quien).length;
      return suyos >= yaDados[quien] && pasoDe(estado, quien) !== null;
    });
    const quien = previsto ?? MEDICOS.find((cual) => pasoDe(estado, cual) !== null);
    return quien === undefined ? null : { tipo: 'seguir', quien };
  },
  alternativas: (estado) =>
    MEDICOS.filter((quien) => pasoDe(estado, quien) !== null).map((quien) => ({
      tipo: 'seguir',
      quien,
    })),
  describir: ({ quien }, estado) => {
    const paso = pasoDe(estado, quien);
    return `${COMO[quien]} ${paso === null ? 'ya ha acabado' : QUE_LE_TOCA[paso](quien)}`;
  },
  narrar: (suceso) => {
    const { quien } = suceso;
    const suyo = COMO[quien];
    const ajeno = COMO[otro(quien)];
    switch (suceso.tipo) {
      case 'lee': {
        const { fila, ve, hay, flecha } = suceso;
        return {
          texto: [
            `${suyo} lee ${fila === quien ? 'su fila' : `la fila de ${ajeno}`} y ve «${ve}».`,
            ...(ve === hay ? [] : [`En el cuadro ya pone «${hay}», pero su foto es de antes.`]),
            ...(flecha ? [`No ha visto lo que ha escrito ${ajeno}, así que tendría que ir antes.`] : []),
          ].join(' '),
          piezas: [quien, `${quien}/foto`],
        };
      }
      case 'escribe':
        return {
          texto: [
            `${suyo} escribe que libra. Hasta que no confirme, solo lo sabe su transacción.`,
            ...(suceso.flecha
              ? [`${ajeno} había leído esa fila y no va a ver el cambio, así que tendría que ir antes.`]
              : []),
          ].join(' '),
          piezas: [quien, otro(quien)],
        };
      case 'aborta':
        return {
          texto: `Hay una flecha en cada sentido. Se aborta a ${suyo}, y nada de lo suyo llega al cuadro.`,
          piezas: [quien, otro(quien)],
        };
      case 'confirma':
        return {
          texto: suceso.libra
            ? `${suyo} confirma y pasa a estar libre. ${suceso.quedan === 0 ? 'No queda nadie de guardia.' : 'Queda uno de guardia.'}`
            : `${suyo} confirma sin haber cambiado nada, porque ha visto que ${ajeno} libraba.`,
          piezas: [quien, ...(suceso.libra ? ['cuadro', `cuadro/${quien}`] : [])],
        };
      case 'ya-esta':
        return { texto: `La transacción de ${suyo} ya ha acabado.` };
    }
  },
  piezas: () => ['cuadro', ...MEDICOS],
  examinar,
  invariantes: [
    {
      nombre: 'con las flechas, siempre queda alguien de guardia',
      seCumple: ({ protocolo, cuadro }) => protocolo === 'foto' || deGuardia(cuadro) > 0,
    },
    {
      nombre: 'en el cuadro solo está lo que se ha confirmado',
      seCumple: ({ cuadro, transacciones }) =>
        MEDICOS.every((quien) => {
          const { escribe, acaba } = transacciones[quien];
          return (cuadro[quien] === 'libre') === (escribe && acaba?.como === 'confirma');
        }),
    },
  ],
};
