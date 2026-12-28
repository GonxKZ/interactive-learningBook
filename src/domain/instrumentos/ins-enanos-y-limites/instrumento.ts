/**
 * Cuatro cálculos y lo que los frena. En cada paso hay un hilo más, y las cuentas se reparten entre todos. Traer las líneas y
 * la cadena no se reparten, así que llega un momento en que otro hilo no sirve. El lector cambia de cálculo y le quita a la
 * memoria el límite del ancho de banda, que es lo que preguntaron en Berkeley.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  CALCULOS,
  elQueManda,
  ENANOS,
  FRENOS,
  hastaCuantos,
  MEDIDOS,
  MEMORIA,
  SU_ENANO,
  tardaCon,
  tiemposDe,
} from './frenos.ts';
import type { Calculo, Freno, FrenoDeBerkeley, Tiempos } from './frenos.ts';

export const HILOS_COMO_MUCHO = 16;

export interface Configuracion {
  readonly calculo: Calculo;
  /** La memoria da todas las líneas que se le pidan, aunque cada una tarde lo mismo en llegar. */
  readonly sinFin: boolean;
}
export interface Estado extends Configuracion {
  readonly hilos: number;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'calculo'; readonly calculo: Calculo }
  | { readonly tipo: 'memoria' };

export type Suceso =
  | { readonly tipo: 'otro-hilo'; readonly queda: Estado }
  | { readonly tipo: 'calculo'; readonly queda: Estado }
  | { readonly tipo: 'memoria'; readonly antes: Estado; readonly queda: Estado }
  | { readonly tipo: 'no-hay-mas' };

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

/** «116 500 ns». Con cuatro cifras no se separan los miles. */
export function enNs(n: number): string {
  const cifras = String(Math.round(n));
  return `${cifras.length < 5 ? cifras : cifras.replace(/\B(?=(?:\d{3})+$)/gu, '\u202F')}\u00A0ns`;
}
export const enHilos = (cuantos: number): string => (cuantos === 1 ? 'un hilo' : `${cuantos} hilos`);
const conComa = (n: number): string => n.toFixed(1).replace(/\.0$/u, '').replace('.', ',');
export const losTiempos = ({ calculo, hilos, sinFin }: Estado): Tiempos => tiemposDe(calculo, hilos, sinFin);
export const loQueTarda = ({ calculo, hilos, sinFin }: Estado): number => tardaCon(calculo, hilos, sinFin);
/** «2,6 veces antes que con uno». */
export function comparado(estado: Estado): string {
  if (estado.hilos === 1) return 'con un hilo';
  const veces = tardaCon(estado.calculo, 1, estado.sinFin) / loQueTarda(estado);
  return veces < 1.05 ? 'lo mismo que con uno' : `${conComa(veces)} veces antes que con uno`;
}

export const NOMBRE_DEL_FRENO: Readonly<Record<Freno, string>> = {
  cuentas: 'las cuentas',
  lineas: 'traer las líneas',
  cadena: 'la cadena',
};
const QUE_HACE: Readonly<Record<Calculo, string>> = {
  parejas: 'Compara cada estrella con otras doscientas cincuenta.',
  plantilla: 'Cada punto sale de sus cuatro vecinos.',
  enlaces: 'Sigue una lista de 64 MB, y cada dato dice dónde está el siguiente.',
  automata: 'Lee un texto letra a letra, y una tabla dice a qué estado se pasa.',
};
const enCodigo = (calculo: Calculo): string => `\`${calculo}\``;

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'sigue': {
      if (estado.hilos >= HILOS_COMO_MUCHO) return { estado, sucesos: [{ tipo: 'no-hay-mas' }] };
      const queda = { ...estado, hilos: estado.hilos + 1 };
      return { estado: queda, sucesos: [{ tipo: 'otro-hilo', queda }] };
    }
    case 'calculo': {
      const queda = { ...estado, calculo: accion.calculo };
      return { estado: queda, sucesos: [{ tipo: 'calculo', queda }] };
    }
    case 'memoria': {
      const queda = { ...estado, sinFin: !estado.sinFin };
      return { estado: queda, sucesos: [{ tipo: 'memoria', antes: estado, queda }] };
    }
  }
}

function narrarOtroHilo(estado: Estado): string {
  const tiempos = losTiempos(estado);
  const manda = elQueManda(tiempos);
  const antes = tiemposDe(estado.calculo, estado.hilos - 1, estado.sinFin);
  const cuentas = `Con ${enHilos(estado.hilos)} las cuentas son ${enNs(tiempos.cuentas)}.`;
  if (manda === 'cuentas') return `${cuentas} Siguen mandando, y el hilo nuevo se nota.`;
  return elQueManda(antes) === 'cuentas'
    ? `${cuentas} Ya manda ${NOMBRE_DEL_FRENO[manda]}, con ${enNs(tiempos[manda])}, y el siguiente hilo no va a servir.`
    : `${cuentas} Da igual, porque manda ${NOMBRE_DEL_FRENO[manda]}. Se sigue tardando ${enNs(tiempos[manda])}.`;
}
function narrarMemoria(antes: Estado, queda: Estado): string {
  const [tardaba, tarda] = [loQueTarda(antes), loQueTarda(queda)];
  if (!queda.sinFin)
    return `La memoria vuelve a dar ${String(MEMORIA.ancho).replace('.', ',')} GB por segundo.`;
  const gana = tarda < tardaba * 0.99;
  return `La memoria da ya todas las líneas que se le pidan a la vez. ${
    gana
      ? `De ${enNs(tardaba)} se pasa a ${enNs(tarda)}.`
      : `Aquí se tarda lo mismo, porque lo que manda es ${NOMBRE_DEL_FRENO[elQueManda(losTiempos(queda))]}.`
  }`;
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function explicarFreno(freno: Freno, estado: Estado): string {
  const { instrucciones, lineas, eslabon } = MEDIDOS[estado.calculo];
  if (freno === 'cuentas')
    return `Son ${instrucciones} instrucciones, a dieciséis por nanosegundo, entre ${enHilos(estado.hilos)}.`;
  if (freno === 'lineas')
    return estado.sinFin
      ? 'La memoria las da todas a la vez, y no hay cola.'
      : `Son ${String(lineas).replace('.', ',')} líneas de 64 bytes, y la memoria da lo mismo con un hilo que con dieciséis.`;
  return eslabon === 0
    ? 'Aquí ningún paso espera al anterior.'
    : `Cada paso necesita lo que da el anterior, que tarda ${String(eslabon).replace('.', ',')}\u00A0ns. No se puede repartir.`;
}

const LO_FRENA: Readonly<Record<FrenoDeBerkeley, string>> = {
  cuentas: 'las cuentas',
  ancho: 'el ancho de banda',
  latencia: 'la latencia de la memoria',
  depende: 'depende del problema',
  'no-se-sabe': 'un signo de interrogación',
  nada: 'no hay nada que lo ayude',
};

function examinarEnano(id: string, numero: number): PiezaViva | null {
  const enano = ENANOS[numero - 1];
  if (enano === undefined) return null;
  const { nombre, freno, tambien } = enano;
  const suyo = CALCULOS.find((calculo) => SU_ENANO[calculo] === numero);
  return {
    id,
    padre: 'enanos',
    nombre: `${numero}. ${nombre}`,
    valor: tambien === undefined ? LO_FRENA[freno] : `${LO_FRENA[freno]} y ${LO_FRENA[tambien]}`,
    explicacion:
      suyo === undefined
        ? 'Lo que contestaron en Berkeley en 2006.'
        : `Lo que contestaron en Berkeley en 2006. De esta clase es ${enCodigo(suyo)}.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const freno = FRENOS.find((uno) => uno === id);
  if (freno !== undefined)
    return {
      id,
      padre: 'tiempo',
      nombre: { cuentas: 'Las cuentas', lineas: 'Traer las líneas', cadena: 'La cadena' }[freno],
      valor: enNs(losTiempos(estado)[freno]),
      explicacion: explicarFreno(freno, estado),
      partes: [],
      relaciones: [],
    };
  if (id === 'tiempo') {
    const cuantos = hastaCuantos(estado.calculo, estado.sinFin);
    return {
      id,
      padre: null,
      nombre: `Lo que tarda \`${estado.calculo}\``,
      valor: enNs(loQueTarda(estado)),
      explicacion: `${QUE_HACE[estado.calculo]} Por cada mil pasos, tarda lo que tarde lo más lento de las tres cosas. ${
        cuantos === Number.POSITIVE_INFINITY
          ? 'Ahora no hay nada que frene a los hilos.'
          : cuantos === 0
            ? 'Más hilos no sirven.'
            : `Los hilos sirven hasta ${Math.ceil(cuantos)}.`
      }`,
      partes: [...FRENOS],
      relaciones: [],
    };
  }
  if (id === 'enanos')
    return {
      id,
      padre: null,
      nombre: 'Los trece enanos',
      valor: `el ${SU_ENANO[estado.calculo]}, ${ENANOS[SU_ENANO[estado.calculo] - 1]?.nombre ?? ''}`,
      explicacion:
        'Los colores dicen qué frenaba a cada uno según el informe de 2006. El marcado es el del cálculo que se está mirando.',
      partes: ENANOS.map((_, i) => `enano/${i + 1}`),
      relaciones: [],
    };
  const numero = /^enano\/(\d+)$/u.exec(id)?.[1];
  return numero === undefined ? null : examinarEnano(id, Number(numero));
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-enanos-y-limites',
  iniciar: ({ calculo, sinFin }) => ({ calculo, sinFin, hilos: 1 }),
  reducir,
  siguiente: ({ hilos }) => (hilos < HILOS_COMO_MUCHO ? { tipo: 'sigue' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue':
        return estado.hilos < HILOS_COMO_MUCHO
          ? `Pon ${enHilos(estado.hilos + 1)}`
          : `Ya hay ${enHilos(estado.hilos)}`;
      case 'calculo':
        return `Mira ${enCodigo(accion.calculo)}`;
      case 'memoria':
        return estado.sinFin ? 'Devuélvele el límite a la memoria' : 'Quítale el límite a la memoria';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'otro-hilo':
        return { texto: narrarOtroHilo(suceso.queda), categoria: 'ilustracion' };
      case 'calculo': {
        const { queda } = suceso;
        const manda = elQueManda(losTiempos(queda));
        return {
          texto: `${QUE_HACE[queda.calculo]} Con ${enHilos(queda.hilos)} tarda ${enNs(loQueTarda(queda))}, y ${
            manda === 'cuentas' ? 'mandan las cuentas' : `manda ${NOMBRE_DEL_FRENO[manda]}`
          }.`,
        };
      }
      case 'memoria':
        return { texto: narrarMemoria(suceso.antes, suceso.queda) };
      case 'no-hay-mas':
        return { texto: `Aquí hay ${HILOS_COMO_MUCHO} hilos como mucho.` };
    }
  },
  piezas: () => ['tiempo', 'enanos'],
  examinar,
  invariantes: [
    {
      nombre: 'se tarda lo que tarda lo más lento',
      seCumple: (estado) => {
        const tiempos = losTiempos(estado);
        return FRENOS.every((freno) => tiempos[freno] <= loQueTarda(estado));
      },
    },
    {
      nombre: 'con más hilos nunca se tarda más',
      seCumple: (estado) =>
        estado.hilos >= 1 &&
        estado.hilos <= HILOS_COMO_MUCHO &&
        loQueTarda(estado) <= tardaCon(estado.calculo, 1, estado.sinFin),
    },
    {
      nombre: 'quitar el límite de la memoria no retrasa a nadie',
      seCumple: (estado) =>
        loQueTarda({ ...estado, sinFin: true }) <= loQueTarda({ ...estado, sinFin: false }),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'ocho-hilos',
    titulo: 'La plantilla, hasta ocho hilos',
    invitacion:
      'Cada paso es un hilo más. Mira sobre qué descansa la tapa, y después cambia de cálculo y quítale el límite a la memoria.',
    configuracion: { calculo: 'plantilla', sinFin: false },
    horizonte: 7,
    fotogramas: [0, 2, 7],
    prediccion: {
      pregunta: '¿Cuántas veces antes acaban ocho hilos que uno solo?',
      opciones: ['Ocho', 'Cerca de cinco', 'Menos de tres'],
      segun: 'esta-historia',
      hastaElHorizonte: true,
      correcta: ([{ estado }]) => {
        const veces = tardaCon(estado.calculo, 1, estado.sinFin) / loQueTarda(estado);
        return veces >= 7.5 ? 0 : veces >= 4 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const tiempos = losTiempos(estado);
        return `Las cuentas bajan a ${enNs(tiempos.cuentas)}, y traer las líneas sigue siendo ${enNs(tiempos.lineas)}. Desde el tercer hilo se tarda siempre lo mismo.`;
      },
    },
  },
  {
    id: 'nada-ayuda',
    titulo: 'El que no tiene arreglo',
    invitacion: 'Dale hilos al autómata, y quítale después el límite a la memoria.',
    configuracion: { calculo: 'automata', sinFin: false },
    horizonte: 7,
    fotogramas: [0, 7],
    prediccion: {
      pregunta: '¿Qué tarda un texto de mil letras con ocho hilos, si con uno son 1500 nanosegundos?',
      opciones: ['Unos 190', 'Unos 440', '1500'],
      segun: 'esta-historia',
      hastaElHorizonte: true,
      correcta: ([{ estado }]) => {
        const tarda = loQueTarda(estado);
        return tarda < 300 ? 0 : tarda < 1000 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `${enNs(loQueTarda(estado))}, lo mismo. Hasta que no se sabe a qué estado lleva una letra no se puede mirar la siguiente. En el informe de Berkeley, a los autómatas no los ayuda nada.`,
    },
  },
  {
    id: 'sin-limite',
    titulo: 'La pregunta de IBM',
    invitacion: 'La memoria da todas las líneas que se le pidan. Busca cuál de los cuatro lo agradece.',
    configuracion: { calculo: 'enlaces', sinFin: true },
    horizonte: 7,
    fotogramas: [0, 7],
  },
  {
    id: 'solo-cuentas',
    titulo: 'El que aprovecha todos',
    invitacion: 'Comparar estrellas casi no toca la memoria. Dale los dieciséis.',
    configuracion: { calculo: 'parejas', sinFin: false },
    horizonte: 15,
    fotogramas: [0, 15],
  },
];

export const mesaDeEnanos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-enanos-y-limites',
    titulo: 'Tres tiempos y una tapa',
    resumen: 'Lo que frena a cuatro cálculos según se les dan hilos, y los trece enanos de Berkeley.',
    representa: [
      'Los tres tiempos del capítulo por cada mil pasos, con las instrucciones y las líneas que contó el programa.',
      'Un núcleo de 4 GHz que hace cuatro instrucciones por ciclo, y la memoria que se midió en este portátil.',
      'Lo que frenaba a cada enano según el informe de 2006.',
    ],
    omite: [
      'Lo que cuesta crear los hilos y repartir el trabajo.',
      'Que las tres cosas se pueden estorbar. Aquí van a la vez, y se tarda lo que tarde la más larga.',
      'Que una lista no se puede partir, pero ocho listas distintas sí se siguen a la vez.',
    ],
    fuentes: [
      {
        recurso: '16_pap_2006_asanovic_keutzer_patterson_view_from_berkeley_parallel_patterns',
        lugar: 'fig. 9, p. 45 (PDF 47)',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeEnanos);
