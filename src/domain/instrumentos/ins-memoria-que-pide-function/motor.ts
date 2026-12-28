/** Guardar una lambda en una caja, pregunta a pregunta, hasta saber si ha hecho falta pedir memoria. */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { DATOS, DE_LA_CAJA, disponer, juzgar, letraDe, recortar } from './lambda.ts';
import type { Caja, Captura } from './lambda.ts';
import { dondeEsta, examinar, hacenFalta, piezas, respuestaDe, todasLasPiezas } from './piezas.ts';
import type { Estado, Fase, Pregunta } from './piezas.ts';
import { contarDondeQueda, contarSiCabe, contarSiSeAcepta, contarSiSeLleva } from './relato.ts';

export type { Estado } from './piezas.ts';

export interface Configuracion {
  readonly capturas: readonly Captura[];
  readonly caja: Caja;
}

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'poner'; readonly captura: Captura }
  | { readonly tipo: 'quitar'; readonly lugar: number }
  | { readonly tipo: 'caja'; readonly caja: Caja };

export interface Suceso {
  readonly tipo: Exclude<Fase, 'escrita'> | 'cambia' | 'no-procede';
  readonly texto: string;
  readonly piezas: readonly string[];
}

type Paso = Transicion<Estado, Suceso>;

const iniciar = ({ capturas, caja }: Configuracion): Estado => ({
  capturas: recortar(capturas),
  caja,
  fase: 'escrita',
  peticiones: 0,
});

/** Donde ha decidido la biblioteca, con lo que haya costado. */
const guardar = (estado: Estado): Estado => {
  const guardada: Estado = { ...estado, fase: 'guardada', peticiones: 0 };
  return dondeEsta(guardada) === 'bloque' ? { ...guardada, peticiones: 1 } : guardada;
};

const noProcede = (estado: Estado, texto: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', texto, piezas: [] }],
});

function dar(antes: Estado, estado: Estado, tipo: Suceso['tipo'], texto: string): Paso {
  const ids = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)])];
  const cambiadas = ids.filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: [{ tipo, texto, piezas: cambiadas }] };
}

const FASE_DE: Readonly<Record<Pregunta, Exclude<Fase, 'escrita' | 'guardada' | 'rechazada'>>> = {
  'se-acepta': 'aceptada',
  cabe: 'medida',
  'se-lleva': 'mirada',
};
const CONTAR: Readonly<Record<Pregunta, (estado: Estado) => string>> = {
  'se-acepta': contarSiSeAcepta,
  cabe: contarSiCabe,
  'se-lleva': contarSiSeLleva,
};

const acabada = ({ fase }: Estado): boolean => fase === 'guardada' || fase === 'rechazada';

const pendiente = (estado: Estado): Pregunta | undefined =>
  hacenFalta(estado).find((pregunta) => respuestaDe(estado, pregunta) === null);

/**
 * Lo que cambia el lector. Si aún no se había llegado al final, se empieza a preguntar otra vez. Si ya se había
 * llegado, se ve al momento dónde queda la lambda nueva.
 */
function cambiar(antes: Estado, cambio: Partial<Estado>, texto: string): Paso {
  const escrita: Estado = { ...antes, ...cambio, fase: 'escrita', peticiones: 0 };
  if (!acabada(antes)) return dar(antes, escrita, 'cambia', texto);
  const { seAcepta } = juzgar(escrita.capturas, escrita.caja);
  const final: Estado = seAcepta ? guardar(escrita) : { ...escrita, fase: 'rechazada' };
  const desenlace = seAcepta ? contarDondeQueda(final) : contarSiSeAcepta(final);
  return dar(antes, final, 'cambia', `${texto} ${desenlace}`);
}

function avanzar(estado: Estado): Paso {
  if (acabada(estado)) {
    return noProcede(estado, 'Ya está. Quita o pon algo entre los corchetes, o cambia de caja.');
  }
  const pregunta = pendiente(estado);
  if (pregunta === undefined) {
    return dar(estado, guardar(estado), 'guardada', contarDondeQueda(estado));
  }
  const rechazada = pregunta === 'se-acepta' && !juzgar(estado.capturas, estado.caja).seAcepta;
  const fase = rechazada ? 'rechazada' : FASE_DE[pregunta];
  return dar(estado, { ...estado, fase }, fase, CONTAR[pregunta](estado));
}

function reducir(estado: Estado, accion: Accion): Paso {
  const { capturas } = estado;
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'poner': {
      const nuevas = [...capturas, accion.captura];
      const { tipo } = DATOS[accion.captura];
      if (recortar(nuevas).length < nuevas.length) {
        return noProcede(estado, `Un \`${tipo}\` más ya no cabe en el dibujo. Quita algo antes.`);
      }
      const texto = `La lambda captura también \`${letraDe(capturas.length)}\`, de tipo \`${tipo}\`.`;
      return cambiar(estado, { capturas: nuevas }, texto);
    }
    case 'quitar': {
      if (capturas[accion.lugar] === undefined) return noProcede(estado, 'Ahí no hay ninguna captura.');
      const quedan = capturas.filter((_, lugar) => lugar !== accion.lugar);
      return cambiar(estado, { capturas: quedan }, `Se quita \`${letraDe(accion.lugar)}\` de los corchetes.`);
    }
    case 'caja': {
      const { nombre } = DE_LA_CAJA[accion.caja];
      if (accion.caja === estado.caja) return noProcede(estado, `La caja ya es \`${nombre}\`.`);
      return cambiar(estado, { caja: accion.caja }, `Ahora la caja es \`${nombre}\`.`);
    }
  }
}

const LO_QUE_TOCA: Readonly<Record<Pregunta, string>> = {
  'se-acepta': 'Preguntar si la caja la acepta',
  cabe: 'Medir la lambda',
  'se-lleva': 'Mirar cómo se copia',
};

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'avanzar': {
      const pregunta = pendiente(estado);
      return acabada(estado) ? 'Seguir' : pregunta === undefined ? 'Guardarla' : LO_QUE_TOCA[pregunta];
    }
    case 'poner':
      return `Capturar un \`${DATOS[accion.captura].tipo}\``;
    case 'quitar': {
      const letra = letraDe(accion.lugar);
      return letra === '' ? 'Quitar una captura que no está' : `Quitar \`${letra}\``;
    }
    case 'caja':
      return `Guardarla en \`${DE_LA_CAJA[accion.caja].nombre}\``;
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-memoria-que-pide-function',
  iniciar,
  reducir,
  siguiente: (estado) => (acabada(estado) ? null : { tipo: 'avanzar' }),
  describir,
  narrar: ({ texto, piezas: tocadas }) => (tocadas.length === 0 ? { texto } : { texto, piezas: tocadas }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'lo que se guarda en el hueco cabe en él',
      seCumple: (estado) =>
        dondeEsta(estado) !== 'hueco' || disponer(estado.capturas).bytes <= DE_LA_CAJA[estado.caja].hueco,
    },
    {
      nombre: 'los datos de la lambda no se pisan ni dejan bytes sin contar',
      seCumple: ({ capturas }) => {
        const { bytes, sitios, rellenos } = disponer(capturas);
        const enOrden = [...sitios, ...rellenos].sort((uno, otro) => uno.desde - otro.desde);
        return (
          enOrden.reduce((hasta, sitio) => (sitio.desde === hasta ? hasta + sitio.bytes : NaN), 0) === bytes
        );
      },
    },
    {
      nombre: 'se pide memoria una vez por bloque, y ninguna si no lo hay',
      seCumple: (estado) => estado.peticiones === (dondeEsta(estado) === 'bloque' ? 1 : 0),
    },
  ],
};
