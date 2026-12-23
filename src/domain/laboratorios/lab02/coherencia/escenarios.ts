/** Las escenas de la mesa `lab02/coherencia`, en el orden en que se recorren. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { contar, enumerar } from '../comun/palabras.ts';
import type { Protocolo } from './tabla.ts';
import type { Accion, Configuracion, Cuentas, Estado, Operacion, Variable } from './tipos.ts';

export type Escena = Escenario<Configuracion, Estado, Accion>;

const leer = (variable: number): Operacion => ({ tipo: 'leer', variable });
const escribir = (variable: number, valor: number): Operacion => ({ tipo: 'escribir', variable, valor });
const sumar = (variable: number): Operacion => ({ tipo: 'sumar', variable });

const repetir = <Cosa>(veces: number, ...cosas: readonly Cosa[]): readonly Cosa[] =>
  Array.from({ length: veces }, () => cosas).flat();

const cuentasDe = ({ sistema }: Estado): Cuentas => sistema.cuentas;

/** Los estados en los que queda la línea 0, por núcleo. */
const estadosFinales = ({ sistema }: Estado): readonly string[] =>
  sistema.copias.map(([copia]) => copia?.estado ?? 'I');

/** El lugar de un número en una lista de opciones que son números. */
const cual = (opciones: readonly number[], valor: number): number => opciones.indexOf(valor);

const UNA_VARIABLE: readonly Variable[] = [{ nombre: 'x', byte: 0 }];

const dosLectores: Escena = {
  id: 'dos-lectores',
  titulo: 'Dos núcleos leen lo mismo',
  invitacion:
    'Cada núcleo lee `x` dos veces. Mira qué hace falta la primera vez y qué hace falta la segunda.',
  configuracion: {
    protocolo: 'msi',
    variables: UNA_VARIABLE,
    programas: [
      [leer(0), leer(0)],
      [leer(0), leer(0)],
    ],
    turnos: [0, 1, 0, 1],
    ritmo: 'mensaje',
  },
  horizonte: 12,
  fotogramas: [0, 2, 5, 8],
  prediccion: {
    pregunta: '¿Cuántas veces tiene que mandar la memoria la línea para esas cuatro lecturas?',
    opciones: ['Una', 'Dos', 'Cuatro'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => cual([1, 2, 4], cuentasDe(estado).deLaMemoria),
    explicacion: ([{ estado }]) =>
      `La manda ${contar(cuentasDe(estado).deLaMemoria, 'vez', 'veces')}, una por núcleo. Las dos copias se quedan en S, y mientras nadie escriba valen las dos. Las lecturas siguientes no salen de su caché.`,
  },
};

const alguienEscribe: Escena = {
  id: 'alguien-escribe',
  titulo: 'Uno de los dos escribe',
  invitacion:
    'Los dos núcleos leen `a`. Luego el 0 escribe un 1 y el 1 la vuelve a leer. Antes de cada paso, intenta adivinar en qué estado quedará cada copia.',
  configuracion: {
    protocolo: 'msi',
    variables: [{ nombre: 'a', byte: 0 }],
    programas: [
      [leer(0), escribir(0, 1)],
      [leer(0), leer(0)],
    ],
    turnos: [0, 1, 0, 1],
    ritmo: 'mensaje',
  },
  horizonte: 16,
  fotogramas: [0, 5, 7, 8, 10, 11],
  prediccion: {
    pregunta: '¿En qué estado acaba la línea en cada caché?',
    opciones: ['En M en la del 0 y en I en la del 1', 'En S en las dos', 'En M en las dos'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => ['M,I', 'S,S', 'M,M'].indexOf(estadosFinales(estado).join()),
    explicacion: ([{ estado }]) =>
      `Las dos en ${enumerar([...new Set(estadosFinales(estado))])}. Al escribir, el núcleo 0 se queda con la única copia, en M. Cuando el 1 vuelve a leer, es el 0 quien se la manda, y los dos pasan a S. Ese estado promete que la memoria está al día, así que la línea también va allí.`,
  },
};

const CUATRO_LINEAS: readonly Variable[] = [0, 1, 2, 3].map((linea) => ({
  nombre: `v[${8 * linea}]`,
  byte: 64 * linea,
}));

const aSolas = (protocolo: Protocolo): Configuracion => ({
  protocolo,
  variables: CUATRO_LINEAS,
  programas: [CUATRO_LINEAS.flatMap((_, linea) => [leer(linea), escribir(linea, linea + 1)]), []],
  turnos: repetir(8, 0),
  ritmo: 'mensaje',
});

const sinAvisarANadie: Escena = {
  id: 'sin-avisar-a-nadie',
  titulo: 'Leer y luego escribir, sin nadie más',
  invitacion:
    'Un núcleo lee un número de cada línea y escribe en él. El otro no hace nada. Compara lo que se oye en el bus con MSI y con MESI.',
  configuracion: aSolas('msi'),
  comparar: { rotulos: ['MSI', 'MESI'], configuracion: aSolas('mesi') },
  horizonte: 32,
  fotogramas: [0, 3, 6, 24],
  prediccion: {
    pregunta: '¿Cuántas peticiones hacen falta con MESI por cada cuatro que hacen falta con MSI?',
    opciones: ['Una', 'Dos', 'Cuatro'],
    segun: 'las-dos-historias',
    correcta: ([msi, mesi]) =>
      cual([1, 2, 4], (4 * cuentasDe(mesi.estado).peticiones) / cuentasDe(msi.estado).peticiones),
    explicacion: ([msi, mesi]) => {
      const [sin, con] = [cuentasDe(msi.estado), cuentasDe(mesi.estado)];
      return `Con MSI son ${numeroEscrito(sin.peticiones)}: una para leer cada línea y otra para escribir en ella, aunque nadie más la tenga. Con MESI son ${numeroEscrito(con.peticiones)}. Al leer una línea que no tiene nadie, la copia queda en E, y pasar de E a M no hay que decírselo a nadie. Ha ocurrido ${contar(con.calladas, 'vez', 'veces')}.`;
    },
  },
};

const JUNTAS: readonly Variable[] = [
  { nombre: 'a', byte: 0 },
  { nombre: 'b', byte: 8 },
];
const SEPARADAS: readonly Variable[] = [
  { nombre: 'a', byte: 0 },
  { nombre: 'b', byte: 64 },
];

const dosContadores = (
  variables: readonly Variable[],
  veces: number,
  ritmo: Configuracion['ritmo'],
): Configuracion => ({
  protocolo: 'mesi',
  variables,
  programas: [repetir(veces, sumar(0)), repetir(veces, sumar(1))],
  turnos: repetir(veces, 0, 1),
  ritmo,
});

const viajes = ({ entreCaches, deLaMemoria }: Cuentas): number => entreCaches + deLaMemoria;

const dosContadoresUnaLinea: Escena = {
  id: 'dos-contadores-una-linea',
  titulo: 'Dos contadores en la misma línea',
  invitacion:
    'El núcleo 0 solo toca `a` y el 1 solo toca `b`. Sigue la línea, que lleva las dos dentro. Después empieza otra vez y elige tú a quién le toca.',
  configuracion: dosContadores(JUNTAS, 4, 'mensaje'),
  horizonte: 32,
  fotogramas: [0, 3, 6, 9, 24],
  prediccion: {
    pregunta: '¿Cuántas de las ocho sumas obligan a mover la línea, si los núcleos se turnan?',
    opciones: ['Dos', 'Cuatro', 'Ocho'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => cual([2, 4, 8], viajes(cuentasDe(estado))),
    explicacion: ([{ estado }]) => {
      const cuentas = cuentasDe(estado);
      return `Cada suma cuesta un viaje, y son ${numeroEscrito(viajes(cuentas))}. En ${numeroEscrito(cuentas.falsas)} de ellos el núcleo encuentra su contador igual que lo dejó: se la habían quitado por el otro contador, que cae al lado. A eso se le llama compartición falsa. Lo hemos contado en un Ryzen 9 8945HS con sumas atómicas. Mientras los dos hilos estaban a la vez en el procesador, casi siempre fue así: de cada cien veces que la línea cambió de núcleo, en 97 o más sirvió para una sola suma. Cuando el sistema paraba a uno de los dos, el otro sumaba miles seguidas sin que la línea se moviera. Si las sumas no son atómicas, las escrituras esperan en una cola mientras llega la línea, y cada viaje sirve para varias.`;
    },
  },
};

const dosContadoresDosLineas: Escena = {
  id: 'dos-contadores-dos-lineas',
  titulo: 'Los mismos contadores, cada uno en su línea',
  invitacion:
    'Ahora `b` empieza en el byte 64. El programa hace lo mismo que antes. Mira cuántas veces hace falta el bus.',
  configuracion: dosContadores(SEPARADAS, 4, 'mensaje'),
  horizonte: 32,
  fotogramas: [0, 3, 6, 12],
  prediccion: {
    pregunta: '¿Cuántas de las ocho sumas obligan a mover una línea?',
    opciones: ['Dos', 'Cuatro', 'Ocho'],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => cual([2, 4, 8], viajes(cuentasDe(estado))),
    explicacion: ([{ estado }]) => {
      const cuentas = cuentasDe(estado);
      return `Solo ${numeroEscrito(viajes(cuentas))}, la primera de cada núcleo. Desde ese momento cada uno tiene su línea en M y no se la quita nadie. El precio es memoria: ahora son 128 bytes para guardar 16.`;
    },
  },
};

const falsoCompartir: Escena = {
  id: 'falso-compartir-mesi',
  titulo: 'Con relleno y sin relleno',
  invitacion:
    'Cada paso es una suma entera, y cada núcleo hace seis. Compara las copias invalidadas de las dos historias.',
  configuracion: dosContadores(JUNTAS, 6, 'operacion'),
  comparar: {
    rotulos: ['Los dos contadores juntos', 'Con 56 bytes de relleno en medio'],
    configuracion: dosContadores(SEPARADAS, 6, 'operacion'),
  },
  horizonte: 12,
  fotogramas: [0, 2, 6, 12],
  prediccion: {
    pregunta: '¿Cuántas copias se invalidan en total si los contadores van juntos y los núcleos se turnan?',
    opciones: ['Ninguna', 'Seis', 'Once', 'Doce'],
    segun: 'las-dos-historias',
    correcta: ([juntos]) => cual([0, 6, 11, 12], cuentasDe(juntos.estado).invalidadas),
    explicacion: ([juntos, separados]) => {
      const [con, sin] = [cuentasDe(juntos.estado), cuentasDe(separados.estado)];
      return `Se invalidan ${numeroEscrito(con.invalidadas)}, una por suma menos la primera, que no tenía a quién quitársela. De las ${numeroEscrito(con.peticiones)} peticiones, ${numeroEscrito(con.falsas)} son por compartición falsa. Con el relleno ${sin.invalidadas === 0 ? 'no se invalida ninguna' : `se invalidan ${numeroEscrito(sin.invalidadas)}`}, y bastan ${contar(sin.peticiones, 'petición', 'peticiones')}.`;
    },
  },
};

const unoEscribeTresLeen = (protocolo: Protocolo): Configuracion => ({
  protocolo,
  variables: [{ nombre: 'dato', byte: 0 }],
  programas: [
    [escribir(0, 1), escribir(0, 2)],
    [leer(0), leer(0)],
    [leer(0), leer(0)],
    [leer(0), leer(0)],
  ],
  turnos: [0, 1, 2, 3, 0, 1, 2, 3],
  ritmo: 'mensaje',
});

const elQueTieneElDato: Escena = {
  id: 'el-que-tiene-el-dato',
  titulo: 'Quién contesta a cada lector',
  invitacion:
    'El núcleo 0 escribe `dato` y los otros tres lo leen, dos veces. Fíjate en quién manda la línea a cada uno, y en si la memoria está al día.',
  configuracion: unoEscribeTresLeen('mesi'),
  comparar: { rotulos: ['MESI', 'MOESI'], configuracion: unoEscribeTresLeen('moesi') },
  horizonte: 40,
  fotogramas: [0, 6, 9, 15, 24],
  prediccion: {
    pregunta: '¿Cuántas veces recibe la memoria la línea con MOESI?',
    opciones: ['Ninguna', 'Dos, una por cada escritura', 'Seis, una por cada lectura'],
    segun: 'las-dos-historias',
    correcta: ([, moesi]) => cual([0, 2, 6], cuentasDe(moesi.estado).aLaMemoria),
    explicacion: ([mesi, moesi]) => {
      const [sin, con] = [cuentasDe(mesi.estado), cuentasDe(moesi.estado)];
      return `${con.aLaMemoria === 0 ? 'Ninguna' : numeroEscrito(con.aLaMemoria)}. El núcleo 0 se queda en O y contesta él a todos: la línea va ${contar(con.entreCaches, 'vez', 'veces')} de una caché a otra. Con MESI contesta a uno, pasa a S y la memoria tiene que guardar la línea (${contar(sin.aLaMemoria, 'vez', 'veces')}) para poder contestar a los demás. A cambio, con MOESI la memoria se queda atrasada, y el día que el núcleo 0 necesite el sitio tendrá que mandársela.`;
    },
  },
};

/** Los núcleos 0 y 1 comparten una línea; el 2 y el 3 van a lo suyo. */
const cuatroNucleos = (protocolo: Protocolo): Configuracion => ({
  protocolo,
  variables: [
    { nombre: 'x', byte: 0 },
    { nombre: 'c', byte: 64 },
    { nombre: 'd', byte: 128 },
  ],
  programas: [
    [leer(0), escribir(0, 1)],
    [leer(0), leer(0)],
    [leer(1), sumar(1)],
    [leer(2), sumar(2)],
  ],
  turnos: [0, 1, 2, 3, 0, 1, 2, 3],
  ritmo: 'mensaje',
});

const muchosNucleos: Escena = {
  id: 'muchos-nucleos',
  titulo: 'Preguntar a todos o preguntar a uno',
  invitacion:
    'Los núcleos 0 y 1 comparten `x`; el 2 y el 3 usan cada uno su variable. Cuenta cuántas veces tiene que mirar una caché por algo que ha pedido otro.',
  configuracion: cuatroNucleos('mesi'),
  comparar: { rotulos: ['Por el bus', 'Con directorio'], configuracion: cuatroNucleos('directorio') },
  horizonte: 40,
  fotogramas: [0, 3, 6, 13, 20],
  prediccion: {
    pregunta: '¿Cuántas de esas búsquedas se ahorran con el directorio?',
    opciones: ['Ninguna', 'La mitad', 'Más de la mitad', 'Todas'],
    segun: 'las-dos-historias',
    correcta: ([bus, directorio]) => {
      const queda = cuentasDe(directorio.estado).busquedas / cuentasDe(bus.estado).busquedas;
      if (queda === 0) return 3;
      if (queda === 1) return 0;
      return queda < 1 / 2 ? 2 : 1;
    },
    explicacion: ([bus, directorio]) => {
      const [sin, con] = [cuentasDe(bus.estado), cuentasDe(directorio.estado)];
      return `Por el bus, cada petición hace mirar a las otras tres cachés: ${contar(sin.busquedas, 'búsqueda')}. El directorio sabe quién tiene la línea y solo le pregunta a ese, y bastan ${numeroEscrito(con.busquedas)}. Se paga con mensajes, que son ${numeroEscrito(con.mensajes)} en lugar de ${numeroEscrito(sin.mensajes)}, porque el directorio reenvía peticiones y espera acuses. Además tiene que guardar una lista por cada línea.`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tres núcleos y tres variables',
  invitacion:
    '`a` y `b` comparten línea y `c` tiene la suya. Elige a quién le toca, pide otras lecturas y escrituras o cambia de protocolo.',
  configuracion: {
    protocolo: 'moesi',
    variables: [...JUNTAS, { nombre: 'c', byte: 64 }],
    programas: [
      [escribir(0, 7), leer(2), sumar(0)],
      [leer(0), sumar(1), leer(2)],
      [leer(1), escribir(2, 5), leer(0)],
    ],
    turnos: [0, 1, 2, 0, 1, 2, 0, 1, 2],
    ritmo: 'mensaje',
  },
  horizonte: 40,
  fotogramas: [0, 6, 14],
};

export const escenariosDeCoherencia: readonly [Escena, ...Escena[]] = [
  dosLectores,
  alguienEscribe,
  sinAvisarANadie,
  dosContadoresUnaLinea,
  dosContadoresDosLineas,
  falsoCompartir,
  elQueTieneElDato,
  muchosNucleos,
  libre,
];
