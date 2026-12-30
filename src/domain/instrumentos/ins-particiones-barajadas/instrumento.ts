/**
 * Mil clientes con dos servidores cada uno. Van llegando, y uno de ellos tumba a los suyos. Se ve a cuántos se lleva por delante
 * según cómo se hayan hecho las parejas. El lector cambia la manera y elige qué cliente es el malo.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Mesa, Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { CLIENTES, mismaPareja, parejasDe, queComparten, reparto } from './parejas.ts';
import type { Manera, Pareja, Tamano } from './parejas.ts';

/** Llegan de doscientos en doscientos. */
export const POR_PASO = 200;

export interface Configuracion {
  readonly servidores: Tamano;
  readonly manera: Manera;
}
export interface Estado extends Configuracion {
  readonly llegados: number;
  /** El cliente que tumba lo que toca. */
  readonly malo: number;
  /** Cuántos de los suyos han caído ya. */
  readonly caidos: 0 | 1 | 2;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'manera'; readonly manera: Manera }
  /** Que el malo sea otro. */
  | { readonly tipo: 'otro' };
export type Suceso =
  { readonly tipo: 'llegan' | 'cae' | 'manera' | 'otro'; readonly queda: Estado } | { readonly tipo: 'nada' };

/* — Lo que se sabe de un estado —————————————————————————————————————————————————— */

const NINGUNA: Pareja = [0, 1];
export const suPareja = ({ servidores, manera }: Configuracion, cliente: number): Pareja =>
  reparto(servidores, manera)[cliente] ?? NINGUNA;
export const losCaidos = (estado: Estado): readonly number[] =>
  suPareja(estado, estado.malo).slice(0, estado.caidos);
export const haAcabado = ({ caidos }: Estado): boolean => caidos === 2;

/** Cuántos clientes hay en cada pareja, en el orden de las parejas. */
export const cuantosEnCada = (
  estado: Estado,
): readonly { readonly pareja: Pareja; readonly clientes: number }[] => {
  const { servidores, manera, llegados } = estado;
  const cuenta = new Map<string, number>();
  for (const pareja of reparto(servidores, manera).slice(0, llegados)) {
    const clave = pareja.join('-');
    cuenta.set(clave, (cuenta.get(clave) ?? 0) + 1);
  }
  return parejasDe(servidores, manera).map((pareja) => ({
    pareja,
    clientes: cuenta.get(pareja.join('-')) ?? 0,
  }));
};
export interface Cuenta {
  /** Los que no tienen ya a quién llamar. En las tres, al malo no se le cuenta desde que se sabe quién es. */
  readonly sinNadie: number;
  readonly conUno: number;
  readonly enteros: number;
}
export function laCuenta(estado: Estado): Cuenta {
  const caidos = losCaidos(estado);
  const otros = reparto(estado.servidores, estado.manera).filter(
    (_, cliente) => cliente < estado.llegados && (caidos.length === 0 || cliente !== estado.malo),
  );
  const conCaidos = (cuantos: number): number =>
    otros.filter((pareja) => pareja.filter((servidor) => caidos.includes(servidor)).length === cuantos)
      .length;
  return { sinNadie: conCaidos(2), conUno: conCaidos(1), enteros: conCaidos(0) };
}

/* — Cómo se dice cada cosa —————————————————————————————————————————————————————— */

const enClientes = (cuantos: number): string => (cuantos === 1 ? '1 cliente' : `${cuantos} clientes`);
function narrarLlegada(estado: Estado): string {
  const { llegados, manera } = estado;
  const parejas = cuantosEnCada(estado);
  const con = parejas.filter(({ clientes }) => clientes > 0).length;
  const cuantos = parejas.map(({ clientes }) => clientes);
  const [menos, mas] = [Math.min(...cuantos), Math.max(...cuantos)];
  return `Van ${llegados} clientes, en ${con} parejas. ${
    menos === mas ? `En cada una hay ${mas}.` : `En la que más hay ${mas}, y en la que menos, ${menos}.`
  }${manera === 'fijas' && llegados === CLIENTES ? ' Ningún servidor está en dos parejas.' : ''}`;
}
function narrarCaida(estado: Estado): string {
  const [uno, otro] = suPareja(estado, estado.malo);
  const { sinNadie, conUno, enteros } = laCuenta(estado);
  if (estado.caidos === 1)
    return `El cliente ${estado.malo} manda algo que tumba lo que toca, y cae el ${uno}. ${
      conUno === 1 ? 'A 1 cliente le queda' : `A ${conUno} clientes les queda`
    } uno de los dos.`;
  const pierden =
    sinNadie === 1 ? 'Se queda 1 cliente sin ninguno' : `Se quedan ${enClientes(sinNadie)} sin ninguno`;
  return `Vuelve a intentarlo en el ${otro}, y también cae. ${pierden}, ${
    conUno === 0 ? 'a nadie le queda uno' : conUno === 1 ? 'a 1 le queda uno' : `a ${conUno} les queda uno`
  } y ${enteros} ni se enteran.`;
}
function narrarCambio(tipo: 'manera' | 'otro', estado: Estado): string {
  const { sinNadie, conUno } = laCuenta(estado);
  const [uno, otro] = suPareja(estado, estado.malo);
  const empieza =
    tipo === 'manera'
      ? estado.manera === 'fijas'
        ? `Ahora hay ${parejasDe(estado.servidores, 'fijas').length} parejas fijas.`
        : `Ahora vale cualquiera de las ${parejasDe(estado.servidores, 'barajadas').length} parejas.`
      : `Ahora el malo es el cliente ${estado.malo}, que tiene el ${uno} y el ${otro}.`;
  return `${empieza} Al caer sus dos servidores se quedan ${sinNadie} sin ninguno y ${conUno} con uno.`;
}

/* — Lo que puede pasar —————————————————————————————————————————————————————— */

/** Al cambiar algo se enseña ya con todos y con los dos caídos, para poder comparar. */
const yaCaidos = (estado: Estado): Estado => ({ ...estado, llegados: CLIENTES, caidos: 2 });

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const nada: Transicion<Estado, Suceso> = { estado, sucesos: [{ tipo: 'nada' }] };
  switch (accion.tipo) {
    case 'sigue': {
      if (haAcabado(estado)) return nada;
      if (estado.llegados < CLIENTES) {
        const queda: Estado = { ...estado, llegados: estado.llegados + POR_PASO };
        return { estado: queda, sucesos: [{ tipo: 'llegan', queda }] };
      }
      const queda: Estado = { ...estado, caidos: estado.caidos === 0 ? 1 : 2 };
      return { estado: queda, sucesos: [{ tipo: 'cae', queda }] };
    }
    case 'manera': {
      if (accion.manera === estado.manera) return nada;
      const queda = yaCaidos({ ...estado, manera: accion.manera });
      return { estado: queda, sucesos: [{ tipo: 'manera', queda }] };
    }
    case 'otro': {
      // El siguiente que tenga otra pareja, dando la vuelta si hace falta.
      const suya = suPareja(estado, estado.malo);
      const siguiente = Array.from({ length: CLIENTES }, (_, i) => (estado.malo + 1 + i) % CLIENTES).find(
        (cliente) => !mismaPareja(suPareja(estado, cliente), suya),
      );
      const queda = yaCaidos({ ...estado, malo: siguiente ?? estado.malo });
      return { estado: queda, sucesos: [{ tipo: 'otro', queda }] };
    }
  }
}

/* — Las piezas ——————————————————————————————————————————————————————————————— */

function examinarServidor(estado: Estado, servidor: number): PiezaViva {
  const { servidores, manera, llegados } = estado;
  const cuantos = reparto(servidores, manera)
    .slice(0, llegados)
    .filter((pareja) => pareja.includes(servidor)).length;
  const caido = losCaidos(estado).includes(servidor);
  const parejas = parejasDe(servidores, manera).filter((pareja) => pareja.includes(servidor)).length;
  return {
    id: `servidor/${servidor}`,
    padre: null,
    nombre: `El servidor ${servidor}`,
    valor: `${caido ? 'caído' : 'en pie'}, con ${enClientes(cuantos)}`,
    explicacion:
      parejas === 1
        ? `Está en una sola pareja, y si cae solo lo nota ella.`
        : `Está en ${parejas} parejas, una con cada uno de los demás.`,
    partes: [],
    relaciones: [],
  };
}
function examinar(estado: Estado, id: string): PiezaViva | null {
  const { servidores, manera, malo } = estado;
  const suelta = { id, padre: null, partes: [], relaciones: [] };
  const [ninguno, uno, dos] = queComparten(suPareja(estado, malo), servidores, manera);
  if (id === 'parejas')
    return {
      ...suelta,
      nombre: manera === 'fijas' ? 'Las parejas fijas' : 'Las parejas barajadas',
      valor: `${ninguno + uno + dos} parejas`,
      explicacion: `Cada línea es una pareja, más gruesa cuantos más clientes tiene. ${uno === 0 ? 'Ninguna comparte' : `${uno} comparten`} un servidor con la del malo, y ${ninguno} no comparten nada.`,
    };
  const { sinNadie, conUno, enteros } = laCuenta(estado);
  if (id === 'sin-nadie')
    return {
      ...suelta,
      nombre: 'Los que se quedan sin ninguno',
      valor: enClientes(sinNadie),
      explicacion: 'Tienen los mismos dos servidores que el malo.',
    };
  if (id === 'con-uno')
    return {
      ...suelta,
      nombre: 'A los que les queda uno',
      valor: enClientes(conUno),
      explicacion:
        'Si vuelven a intentarlo cuando uno no contesta, acaban en el otro. Sin reintentar les fallaría la mitad de las veces.',
    };
  if (id === 'enteros')
    return {
      ...suelta,
      nombre: 'Los que no lo notan',
      valor: enClientes(enteros),
      explicacion: 'No comparten ningún servidor con el malo.',
    };
  const servidor = Array.from({ length: servidores }, (_, i) => i).find((i) => id === `servidor/${i}`);
  return servidor === undefined ? null : examinarServidor(estado, servidor);
}

/* — El motor ————————————————————————————————————————————————————————————————— */

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-particiones-barajadas',
  iniciar: ({ servidores, manera }) => ({ servidores, manera, llegados: 0, malo: 0, caidos: 0 }),
  reducir,
  siguiente: (estado) => (haAcabado(estado) ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        if (haAcabado(estado)) return 'Ya han caído los dos';
        return estado.llegados < CLIENTES
          ? `Llegan ${POR_PASO} clientes`
          : `Cae el ${suPareja(estado, estado.malo)[estado.caidos === 0 ? 0 : 1]}`;
      }
      case 'manera':
        return accion.manera === 'fijas' ? 'Haz las parejas fijas' : 'Baraja las parejas';
      case 'otro':
        return 'Que el malo sea otro cliente';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'llegan':
        return { texto: narrarLlegada(suceso.queda), categoria: 'ilustracion' };
      case 'cae':
        return { texto: narrarCaida(suceso.queda), categoria: 'ilustracion' };
      case 'manera':
      case 'otro':
        return { texto: narrarCambio(suceso.tipo, suceso.queda), categoria: 'ilustracion' };
      case 'nada':
        return { texto: 'Aquí eso no cambia nada.' };
    }
  },
  piezas: ({ servidores }) => [
    'parejas',
    ...Array.from({ length: servidores }, (_, i) => `servidor/${i}`),
    'sin-nadie',
    'con-uno',
    'enteros',
  ],
  examinar,
  invariantes: [
    {
      nombre: 'están todos los clientes que han llegado, menos el malo cuando ya se sabe quién es',
      seCumple: (estado) => {
        const { sinNadie, conUno, enteros } = laCuenta(estado);
        const { llegados, caidos } = estado;
        return sinNadie + conUno + enteros === llegados - (caidos > 0 ? 1 : 0) && llegados <= CLIENTES;
      },
    },
    {
      nombre: 'con las parejas fijas, a nadie le queda uno solo cuando han caído los dos',
      seCumple: (estado) => estado.manera !== 'fijas' || estado.caidos !== 2 || laCuenta(estado).conUno === 0,
    },
    {
      nombre: 'no cae ningún servidor hasta que han llegado todos',
      seCumple: ({ llegados, caidos }) => llegados >= 0 && (caidos === 0 || llegados === CLIENTES),
    },
  ],
};

/* — Las escenas ——————————————————————————————————————————————————————————————— */

/** Los clientes, y los dos que caen. */
const HORIZONTE = CLIENTES / POR_PASO + 2;
const escena = (
  datos: Omit<Escenario<Configuracion, Estado, Accion>, 'horizonte' | 'fotogramas'>,
): Escenario<Configuracion, Estado, Accion> => ({
  ...datos,
  horizonte: HORIZONTE,
  fotogramas: [1, HORIZONTE - 2, HORIZONTE],
});

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  escena({
    id: 'ocho-y-dos',
    titulo: 'Ocho servidores, y dos para cada cliente',
    invitacion:
      'Llegan mil clientes y uno tumba a los suyos. Cambia después a las parejas fijas, y prueba con otro cliente malo.',
    configuracion: { servidores: 8, manera: 'barajadas' },
  }),
  escena({
    id: 'cuatro-parejas-fijas',
    titulo: 'Los mismos ocho, en cuatro parejas fijas',
    invitacion: 'El 0 va siempre con el 1, el 2 con el 3, y a cada cliente se le da una de las cuatro.',
    configuracion: { servidores: 8, manera: 'fijas' },
    prediccion: {
      pregunta: '¿A cuántos clientes les quedará uno de sus dos servidores?',
      opciones: ['A ninguno', 'A la cuarta parte', 'A casi la mitad'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const { conUno } = laCuenta(estado);
        return conUno === 0 ? 0 : conUno < CLIENTES / 3 ? 1 : 2;
      },
      explicacion: ([{ estado }]) => {
        const { sinNadie, conUno, enteros } = laCuenta(estado);
        return conUno === 0
          ? `A ninguno. Quien tiene uno de los que caen tiene también el otro. Se quedan ${sinNadie} sin servicio, y los otros ${enteros} ni se enteran.`
          : `A ${conUno}. Con las parejas barajadas, casi todos los que comparten uno con el malo tienen el otro en pie.`;
      },
    },
  }),
  escena({
    id: 'dieciseis-y-dos',
    titulo: 'Con dieciséis servidores',
    invitacion: 'Ahora hay muchas más parejas. Mira cuántas líneas toca cada servidor que cae.',
    configuracion: { servidores: 16, manera: 'barajadas' },
  }),
];

export const mesaDeParticiones: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-particiones-barajadas',
    titulo: 'A quién se lleva por delante un cliente',
    resumen: 'Mil clientes con dos servidores cada uno, y uno que tumba a los suyos.',
    representa: [
      'La función del capítulo, que saca las dos máquinas de cada cliente de su número. Los mil clientes son los del programa.',
      'Las parejas fijas y las barajadas, con la misma cantidad de servidores.',
    ],
    omite: [
      'Las particiones de más de dos. Con cuatro servidores para cada uno casi nadie coincide en los cuatro.',
      'Que los que caen se levantan. Con el malo encima volverían a caer.',
      'Los demás clientes empujando a los que quedan, que reciben lo de los caídos.',
    ],
    fuentes: [
      {
        recurso: '16_gui_2019_aws_builders_library_shuffle_sharding_workload_isolation',
        lugar: 'pp. 3 a 6',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeParticiones);
