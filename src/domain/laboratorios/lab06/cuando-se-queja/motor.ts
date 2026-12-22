/**
 * Una función genérica que usa algo que quizá no ha pedido, escrita en seis lenguajes. Cada uno pasa por
 * cuatro momentos, escribirla, compilarla, usarla con un tipo y ejecutarla, y se para donde se queja.
 */
import type { IdPieza } from '../../../compartido/identificadores.ts';
import { haCambiado } from '../../nucleo/motor.ts';
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { describir } from './describir.ts';
import { conFranja, SIN_ESCRIBIR, todas, turnosDe } from './estado.ts';
import type { Estado, Franja, Turno } from './estado.ts';
import { narrar } from './narrar.ts';
import { examinar, piezas } from './piezas.ts';
import { quejaDe, REGLAS, salidaDe, sinPedir } from './reglas.ts';
import type { Accion, Suceso } from './sucesos.ts';
import { LENGUAJES } from './tipos.ts';
import type { Configuracion, Lenguaje } from './tipos.ts';

type Paso = Transicion<Estado, Suceso>;

const iniciar = ({ pide, tipo, empatan }: Configuracion): Estado => ({
  configuracion: { pide, tipo, empatan },
  franjas: todas(() => SIN_ESCRIBIR),
});

const TODAS: readonly IdPieza[] = [
  'funcion',
  'tipo',
  ...LENGUAJES.flatMap((lenguaje): IdPieza[] => [`franjas/${lenguaje}`, `franjas/${lenguaje}/queja`]),
];

/** Las piezas que se ven distintas después del paso. */
const lasQueCambian = (antes: Estado, despues: Estado): readonly IdPieza[] =>
  TODAS.filter((id) => haCambiado(examinar(antes, id), examinar(despues, id)));

function escribir(estado: Estado): Paso {
  const despues = { ...estado, franjas: todas(() => ({ ...SIN_ESCRIBIR, momento: 'escribir' })) };
  const { pide } = estado.configuracion;
  return {
    estado: despues,
    sucesos: [{ tipo: 'escribe', pide, piezas: lasQueCambian(estado, despues) }],
  };
}

function pasar(estado: Estado, { lenguaje, momento }: Turno): Paso {
  if (momento === 'escribir') return escribir(estado);
  const { configuracion } = estado;
  const queja = quejaDe(lenguaje, momento, configuracion);
  const salida = momento === 'ejecutar' && queja === null ? salidaDe(configuracion) : null;
  const despues = conFranja(estado, lenguaje, { momento, queja, salida });
  const base = { lenguaje, configuracion, piezas: lasQueCambian(estado, despues) };
  if (queja !== null) return { estado: despues, sucesos: [{ ...base, tipo: 'se-queja', queja }] };
  if (salida !== null) return { estado: despues, sucesos: [{ ...base, tipo: 'ejecuta', salida }] };
  return { estado: despues, sucesos: [{ ...base, tipo: momento === 'compilar' ? 'compila' : 'usa' }] };
}

function dar(estado: Estado): Paso {
  const [turno] = turnosDe(estado);
  return turno === undefined ? { estado, sucesos: [{ tipo: 'acabado' }] } : pasar(estado, turno);
}

function darMomento(estado: Estado): Paso {
  const [primero] = turnosDe(estado);
  const sucesos: Suceso[] = [];
  let ahora = estado;
  do {
    const paso = dar(ahora);
    ahora = paso.estado;
    sucesos.push(...paso.sucesos);
  } while (primero !== undefined && turnosDe(ahora)[0]?.momento === primero.momento);
  return { estado: ahora, sucesos };
}

function pedir(estado: Estado, pide: Configuracion['pide']): Paso {
  if (pide === estado.configuracion.pide) return { estado, sucesos: [{ tipo: 'igual' }] };
  const despues = iniciar({ ...estado.configuracion, pide });
  return { estado: despues, sucesos: [{ tipo: 'pide', pide, piezas: lasQueCambian(estado, despues) }] };
}

/** Vuelve a como estaba al acabar de compilarla. Quien se quejó entonces sigue parado. */
const alCompilarla = (franja: Franja): Franja =>
  franja.momento === 'usar' || franja.momento === 'ejecutar'
    ? { momento: 'compilar', queja: null, salida: null }
    : franja;

function usar(estado: Estado, { con: tipo, empatan }: Extract<Accion, { tipo: 'usar' }>): Paso {
  const { configuracion, franjas } = estado;
  if (tipo === configuracion.tipo && empatan === configuracion.empatan) {
    return { estado, sucesos: [{ tipo: 'igual' }] };
  }
  const despues: Estado = {
    configuracion: { ...configuracion, tipo, empatan },
    franjas: todas((lenguaje) => alCompilarla(franjas[lenguaje])),
  };
  return {
    estado: despues,
    sucesos: [{ tipo: 'cambia-el-uso', con: tipo, empatan, piezas: lasQueCambian(estado, despues) }],
  };
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'paso':
      return dar(estado);
    case 'momento':
      return darMomento(estado);
    case 'pedir':
      return pedir(estado, accion.pide);
    case 'usar':
      return usar(estado, accion);
  }
}

const lasQue = (
  { franjas }: Estado,
  cumple: (franja: Franja, lenguaje: Lenguaje) => boolean,
): readonly Franja[] =>
  LENGUAJES.filter((lenguaje) => cumple(franjas[lenguaje], lenguaje)).map((lenguaje) => franjas[lenguaje]);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab06/cuando-se-queja',
  iniciar,
  reducir,
  siguiente: (estado) => (turnosDe(estado).length === 0 ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre:
        'si la función se comprueba contra lo que pide y se acepta, después nadie señala dentro de ella',
      seCumple: (estado) =>
        lasQue(
          estado,
          ({ momento, queja }, lenguaje) =>
            REGLAS[lenguaje].alCompilarla === 'la-compara-con-lo-pedido' &&
            momento !== 'compilar' &&
            queja?.donde === 'funcion',
        ).length === 0,
    },
    {
      nombre: 'quien se ha quejado no ejecuta nada',
      seCumple: (estado) =>
        lasQue(estado, ({ queja, salida }) => queja !== null && salida !== null).length === 0,
    },
    {
      nombre: 'los que llegan al final escriben lo mismo',
      seCumple: (estado) =>
        lasQue(estado, ({ momento, queja }) => momento === 'ejecutar' && queja === null).every(
          ({ salida }) => salida?.join() === salidaDe(estado.configuracion).join(),
        ),
    },
    {
      nombre: 'quien comprueba lo que se pide señala la llamada y no la función',
      seCumple: (estado) =>
        lasQue(
          estado,
          ({ queja }, lenguaje) => REGLAS[lenguaje].alUsarla !== 'nada' && queja?.donde === 'funcion',
        ).length === 0,
      exigible: ({ configuracion }) => sinPedir(configuracion.pide).length === 0,
    },
  ],
};
