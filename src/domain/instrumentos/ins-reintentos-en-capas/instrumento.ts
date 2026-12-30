/**
 * Una petición que atraviesa unos servicios hasta una base de datos que no contesta. Cada uno prueba las veces que se le diga, y
 * cada intento de uno son varios del siguiente. El lector cambia cuánto insiste cada piso y si el de abajo avisa.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { COMO_MUCHO, enCadaPaso, enLaBase, enTotal, llamadas, losQueInsisten } from './capas.ts';
import type { Pila } from './capas.ts';

export type Configuracion = Pila;
export interface Estado extends Pila {
  /** Los pasos que se han dado. En el primero baja la petición, y en los demás se va rindiendo un servicio cada vez. */
  readonly pasos: number;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  /** El servicio de ese piso pasa a probar una vez más, y después de la cuarta, una sola. */
  | { readonly tipo: 'intentos'; readonly piso: number }
  | { readonly tipo: 'avisa' };

export type Suceso =
  | { readonly tipo: 'paso'; readonly queda: Estado }
  | { readonly tipo: 'cambia'; readonly piso: number | null; readonly antes: Estado; readonly queda: Estado }
  | { readonly tipo: 'nada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

/** Cuántas preguntas ha recibido ya la base de datos. */
export const vanEnLaBase = (estado: Estado): number =>
  estado.pasos === 0 ? 0 : (enCadaPaso(estado)[estado.pasos - 1] ?? enLaBase(estado));
export const haAcabado = (estado: Estado): boolean => estado.pasos >= enCadaPaso(estado).length;
/** El piso que se acaba de rendir, contando desde arriba. */
export const elQueSeRinde = ({ pasos, intentos }: Estado): number | null =>
  pasos < 2 ? null : intentos.length - pasos + 2;

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

const VECES = ['ninguna vez', 'una vez', 'dos veces', 'tres veces', 'cuatro veces'] as const;
const enVeces = (cuantas: number): string => VECES[cuantas] ?? `${cuantas} veces`;
export const enPreguntas = (cuantas: number): string =>
  cuantas === 1 ? '1 pregunta' : `${cuantas} preguntas`;

function narrarPaso(estado: Estado): string {
  const { intentos, avisa } = estado;
  const piso = elQueSeRinde(estado);
  if (piso === null)
    return `La petición baja por ${intentos.length === 1 ? 'el servicio' : `los ${intentos.length} servicios`} y llega a la base de datos, que no contesta.`;
  const van = enPreguntas(vanEnLaBase(estado));
  const arriba = piso === 1;
  const alFinal = arriba ? ` A quien lo pidió le llega un error, y la base de datos ha recibido ${van}.` : '';
  const numero = piso;
  const suyos = intentos[piso - 1] ?? 1;
  if (piso === intentos.length) {
    const contesta = avisa ? ' y contesta que no se reintente' : ' y se rinde';
    return suyos === 1
      ? `El ${numero} no insiste${avisa ? contesta : ', y pasa el error hacia arriba'}.${alFinal}`
      : `El ${numero} prueba ${enVeces(suyos)}${contesta}.${arriba ? alFinal : ` Van ${van}.`}`;
  }
  if (avisa) return `Al ${numero} le llega el aviso, y lo pasa hacia arriba sin insistir.${alFinal}`;
  // Solo se dice «también» si ya ha insistido alguno de los de abajo.
  const tambien = intentos.slice(piso).some((otros) => otros > 1) ? 'también ' : '';
  return suyos === 1
    ? `El ${numero} no insiste, y pasa el error hacia arriba.${alFinal}`
    : `El ${numero} ${tambien}prueba ${enVeces(suyos)}, y cada vez se repite todo lo de debajo.${arriba ? alFinal : ` Van ${van}.`}`;
}
function narrarCambio(piso: number | null, antes: Estado, queda: Estado): string {
  const [eran, son] = [enLaBase(antes), enLaBase(queda)];
  const cuenta =
    eran === son ? `Siguen siendo ${enPreguntas(son)}.` : `De ${eran} se pasa a ${enPreguntas(son)}.`;
  if (piso === null)
    return `${queda.avisa ? 'Cuando se rinde, el de abajo contesta que no se reintente.' : 'El de abajo ya no avisa, y cada uno insiste por su cuenta.'} ${cuenta}`;
  return `El ${piso + 1} prueba ahora ${enVeces(queda.intentos[piso] ?? 1)}. ${cuenta}${
    queda.avisa && piso < queda.intentos.length - 1
      ? ' Con el aviso, lo que insistan los de arriba no cuenta.'
      : ''
  }`;
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

/** Al cambiar algo se enseña ya el resultado entero, para poder comparar. */
const alFinal = (pila: Pila): Estado => ({ ...pila, pasos: enCadaPaso(pila).length });

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  const { intentos, avisa } = estado;
  switch (accion.tipo) {
    case 'sigue': {
      if (haAcabado(estado)) return nada;
      const queda: Estado = { ...estado, pasos: estado.pasos + 1 };
      return { estado: queda, sucesos: [{ tipo: 'paso', queda }] };
    }
    case 'intentos': {
      const { piso } = accion;
      if (intentos[piso] === undefined) return nada;
      const queda = alFinal({
        avisa,
        intentos: intentos.map((suyos, i) => (i === piso ? (suyos % COMO_MUCHO) + 1 : suyos)),
      });
      return { estado: queda, sucesos: [{ tipo: 'cambia', piso, antes: estado, queda }] };
    }
    case 'avisa': {
      const queda = alFinal({ intentos, avisa: !avisa });
      return { estado: queda, sucesos: [{ tipo: 'cambia', piso: null, antes: estado, queda }] };
    }
  }
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { intentos, avisa } = estado;
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  if (id === 'base')
    return {
      ...suelta,
      nombre: 'La base de datos',
      valor: haAcabado(estado)
        ? enPreguntas(enLaBase(estado))
        : `${enPreguntas(vanEnLaBase(estado))} de ${enLaBase(estado)}`,
      explicacion: `No contesta a ninguna. Todas son por lo que ha pedido una persona, y entre todos los servicios se hacen ${enTotal(estado)} llamadas.`,
    };
  const piso = intentos.findIndex((_, i) => id === `servicio/${i + 1}`);
  const suyos = intentos[piso];
  if (suyos === undefined) return null;
  const veces = llamadas(estado)[piso] ?? 1;
  const cuenta = losQueInsisten(estado)[piso] ?? 1;
  return {
    ...suelta,
    nombre: `El servicio ${piso + 1}`,
    valor: suyos === 1 ? 'no insiste' : `prueba ${enVeces(suyos)}`,
    explicacion: `Le llaman ${enVeces(veces)}, y cada vez llama ${enVeces(cuenta)} a${piso === intentos.length - 1 ? ' la base de datos' : 'l de debajo'}.${
      avisa && cuenta < suyos ? ' Podría insistir, pero el aviso le dice que no.' : ''
    }`,
  };
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-reintentos-en-capas',
  iniciar: ({ intentos, avisa }) => ({ intentos, avisa, pasos: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue':
        return haAcabado(estado)
          ? 'Ya se han rendido todos'
          : estado.pasos === 0
            ? 'Llega una petición'
            : `Se rinde el servicio ${estado.intentos.length - estado.pasos + 1}`;
      case 'intentos': {
        const suyos = estado.intentos[accion.piso];
        return suyos === undefined
          ? 'Ese servicio no está'
          : `Que el servicio ${accion.piso + 1} pruebe ${enVeces((suyos % COMO_MUCHO) + 1)}`;
      }
      case 'avisa':
        return estado.avisa ? 'Que el de abajo no avise' : 'Que el de abajo avise de que no se reintente';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'paso':
        return { texto: narrarPaso(suceso.queda), categoria: 'ilustracion' };
      case 'cambia':
        return { texto: narrarCambio(suceso.piso, suceso.antes, suceso.queda), categoria: 'ilustracion' };
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: ({ intentos }) => [...intentos.map((_, i) => `servicio/${i + 1}`), 'base'],
  examinar,
  invariantes: [
    {
      nombre: 'a la base de datos le llega el producto de lo que insiste cada uno',
      seCumple: (estado) =>
        enLaBase(estado) === losQueInsisten(estado).reduce((producto, suyos) => producto * suyos, 1) &&
        vanEnLaBase(estado) <= enLaBase(estado),
    },
    {
      nombre: 'cada servicio prueba entre una y cuatro veces, y no hay más pasos que servicios y uno más',
      seCumple: ({ intentos, pasos }) =>
        intentos.every((suyos) => Number.isInteger(suyos) && suyos >= 1 && suyos <= COMO_MUCHO) &&
        pasos >= 0 &&
        pasos <= intentos.length + 1,
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => {
  const pasos = enCadaPaso(datos.configuracion).length;
  return { ...datos, horizonte: pasos, fotogramas: [1, pasos - 1, pasos] };
};

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'tres-en-cada-una',
    titulo: 'Cinco servicios, y cada uno prueba tres veces',
    invitacion:
      'El número de cada piso es lo que insiste. Tócalo para cambiarlo, y haz que el de abajo avise.',
    configuracion: { intentos: [3, 3, 3, 3, 3], avisa: false },
  }),
  escena({
    id: 'solo-el-de-arriba',
    titulo: 'Que insista uno solo, el de arriba',
    invitacion: 'La base de datos recibe tres preguntas. Mira lo que pasa en los pisos de en medio.',
    configuracion: { intentos: [3, 1, 1, 1, 1], avisa: false },
    prediccion: {
      pregunta: '¿Cuántos de los otros cuatro servicios tienen que repetir su trabajo si solo insiste el 1?',
      opciones: ['Ninguno', 'Solo el 5', 'Los cuatro'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const repiten = llamadas(estado)
          .slice(1, -1)
          .filter((veces) => veces > 1).length;
        return repiten === 0 ? 0 : repiten === 1 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `Los cuatro. A cada uno le llaman tres veces, y entre todos hacen ${enTotal(estado)} llamadas. Si insistiera solo el 5 serían siete, y la base de datos recibiría las mismas tres.`,
    },
  }),
  escena({
    id: 'cuatro-y-dos',
    titulo: 'Cuatro servicios, y dos intentos en cada uno',
    invitacion: 'Son menos pisos y menos intentos. Deja en uno los de algún piso y mira cuánto baja.',
    configuracion: { intentos: [2, 2, 2, 2], avisa: false },
  }),
];

export const mesaDeReintentos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-reintentos-en-capas',
    titulo: 'Todos insisten',
    resumen: 'Una petición, una base de datos que no contesta y unos servicios que prueban otra vez.',
    representa: [
      'La función del capítulo, con los intentos que se quieran en cada servicio.',
      'El orden en que ocurre. Se rinde primero el de abajo, y el de encima lo vuelve a empezar todo.',
      'El aviso de que no se reintente, que los demás pasan hacia arriba.',
    ],
    omite: [
      'Lo que se espera entre un intento y otro, y los plazos. Con cinco servicios, quien lo pidió se habría ido mucho antes.',
      'Los topes de reintentos, que son lo siguiente en el capítulo.',
      'Las demás personas. Todo esto es por una petición, y con la base de datos parada lo hacen todas.',
    ],
    fuentes: [
      { recurso: '16_gui_2019_aws_builders_library_timeouts_retries_backoff_jitter', lugar: 'p. 4' },
      { recurso: '16_lib_2016_google_sre_21_handling_overload', lugar: '«Deciding to Retry»' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeReintentos);
