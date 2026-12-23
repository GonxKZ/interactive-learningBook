/** Las situaciones preparadas de la mesa de los componentes. */
import type { Escenario, Final } from '../../nucleo/motor.ts';
import { cifra, contar, tamano } from '../comun/texto.ts';
import type { Componente } from './componentes.ts';
import { combinaciones } from './estado.ts';
import type { Accion, Configuracion, Estado, Orden } from './estado.ts';
import { recorridos } from './recorridos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;
type Fin = Final<Estado>;

const COMUN: Configuracion = {
  semilla: 2026,
  cuantas: 12,
  reparto: 'juego',
  bytesDeDibujo: 16,
  consulta: ['posicion', 'velocidad'],
  grupo: false,
  bitsDeGeneracion: 12,
  guion: [],
};

/** La primera entidad que empieza con esos componentes y ninguno más. */
function unaCon(configuracion: Configuracion, componentes: readonly Componente[], saltar = 0): number {
  const suyas = combinaciones(configuracion).flatMap((tiene, indice) =>
    tiene.length === componentes.length && componentes.every((uno) => tiene.includes(uno)) ? [indice] : [],
  );
  return suyas[saltar] ?? 0;
}

const TODO: readonly Componente[] = ['posicion', 'velocidad', 'vida', 'dibujo'];
const [UNO, OTRO] = [unaCon(COMUN, TODO), unaCon(COMUN, TODO, 1)];

const veces = (cuantas: number, uno: string, varios: string): string =>
  contar(Math.round(cuantas), uno, varios);

const laMudanza: Escena = {
  id: 'la-mudanza',
  titulo: 'Ponerle veneno a uno',
  invitacion:
    'Doce entidades de un juego. A dos, que ya tienen 36 bytes cada una, se les pone veneno, que son 4 más, y luego se les quita. Mira qué se mueve arriba, en los conjuntos, y qué se mueve abajo, en las tablas.',
  configuracion: {
    ...COMUN,
    guion: [
      { tipo: 'poner', indice: UNO, componente: 'veneno' },
      { tipo: 'poner', indice: OTRO, componente: 'veneno' },
      { tipo: 'quitar', indice: UNO, componente: 'veneno' },
      { tipo: 'quitar', indice: OTRO, componente: 'veneno' },
    ],
  },
  horizonte: 4,
  fotogramas: [0, 1, 3, 4],
  prediccion: {
    pregunta: '¿Cuántos bytes que ya estaban escritos copia cada manera de guardar en los cuatro cambios?',
    opciones: [
      'Las dos, unos pocos: solo cambia el veneno',
      'Los conjuntos, 16; las tablas, 144',
      'Los conjuntos, 4; las tablas, más de 144',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const { dispersos, tablas } = estado.gasto;
      if (tablas.bytes < 40) return 0;
      return dispersos.bytes < 16 && tablas.bytes > 144 ? 2 : 1;
    },
    explicacion: ([{ estado }]) => {
      const { dispersos, tablas } = estado.gasto;
      return (
        `Los conjuntos copian ${contar(dispersos.bytes, 'byte', 'bytes')}, los del último veneno al tapar el hueco. Las tablas, ${cifra(tablas.bytes)}. ` +
        'Cada cambio muda la fila entera, que son 36 bytes, a la tabla de las que tienen veneno o a la de las que no. Y cuando la que se va no era la última de su tabla, otra fila tiene que tapar su hueco. ' +
        'Ese hueco cuesta tanto como la mudanza, y es fácil olvidarlo.'
      );
    },
  },
};

const CON_VENENO: Configuracion = {
  ...COMUN,
  cuantas: 40,
  consulta: ['posicion', 'velocidad', 'veneno'],
  guion: [{ tipo: 'rafaga', cambios: 60 }, { tipo: 'consultar' }],
};

const consultarTres: Escena = {
  id: 'consultar-tres-a-la-vez',
  titulo: 'Las que tienen tres cosas a la vez',
  invitacion:
    'Se busca a las que tienen posición, velocidad y veneno. En la segunda historia, los tres conjuntos son de un grupo de EnTT. Mira a quién hay que preguntar en cada parada.',
  configuracion: CON_VENENO,
  comparar: { rotulos: ['Sin grupo', 'Con grupo'], configuracion: { ...CON_VENENO, grupo: true } },
  horizonte: 40,
  fotogramas: [0, 1, 2, 12],
  prediccion: {
    pregunta: '¿Qué cuesta tener el grupo, que evita todas las preguntas de la consulta?',
    opciones: [
      'Nada: solo es otro orden',
      'Memoria: una lista más con las que lo tienen todo',
      'Copias: poner y quitar veneno mueve cosas en los tres conjuntos',
    ],
    segun: 'las-dos-historias',
    correcta: ([sin, con]) => (con.estado.gasto.dispersos.bytes > sin.estado.gasto.dispersos.bytes ? 2 : 0),
    explicacion: ([sin, con]) => {
      const suelta = recorridos(sin.estado);
      const agrupada = recorridos(con.estado);
      return (
        `Sin grupo, la consulta pasa por ${contar(suelta.enDispersos.length, 'entidad', 'entidades')} y hace ${contar(suelta.preguntas, 'pregunta', 'preguntas')} para encontrar ${cifra(suelta.encontradas)}. Con grupo pasa solo por esas ${cifra(agrupada.encontradas)}, pregunta ${veces(agrupada.preguntas, 'vez', 'veces')} y lee ${contar(agrupada.lineas.dispersos, 'línea', 'líneas')} en vez de ${cifra(suelta.lineas.dispersos)}. ` +
        `Pero los sesenta cambios de antes han copiado ${tamano(con.estado.gasto.dispersos.bytes)} en vez de ${tamano(sin.estado.gasto.dispersos.bytes)}, porque cada entidad que entra o sale del grupo se cambia de sitio en los tres. ` +
        `Las tablas leen ${contar(agrupada.lineas.tablas, 'línea', 'líneas')} y no preguntan nada, con grupo y sin él.`
      );
    },
  },
};

const RAFAGA: readonly Orden[] = Array.from({ length: 20 }, () => ({ tipo: 'rafaga', cambios: 50 }));
const MIL: Configuracion = { ...COMUN, cuantas: 40, reparto: 'parecidas', guion: RAFAGA };

/** Cuántas veces más bytes copian las tablas que los conjuntos. */
const razon = ({ estado: { gasto } }: Fin): number => gasto.tablas.bytes / Math.max(1, gasto.dispersos.bytes);

const milCambios: Escena = {
  id: 'mil-cambios-por-fotograma',
  titulo: 'Mil venenos en un fotograma',
  invitacion:
    'Mil cambios, de cincuenta en cincuenta: poner veneno a quien no lo tiene y quitárselo a quien lo tiene. En la segunda historia, el dibujo de cada entidad ocupa 64 bytes en vez de 16.',
  configuracion: MIL,
  comparar: {
    rotulos: ['Dibujo de 16 bytes', 'Dibujo de 64 bytes'],
    configuracion: { ...MIL, bytesDeDibujo: 64 },
  },
  horizonte: 20,
  fotogramas: [0, 1, 20],
  prediccion: {
    pregunta: '¿Quién copia más bytes cuando crece el dibujo, si el veneno mide lo mismo?',
    opciones: [
      'Nadie: el dibujo no se toca',
      'Las tablas, y los conjuntos se quedan igual',
      'Los dos, en la misma proporción',
    ],
    segun: 'las-dos-historias',
    correcta: ([pequeno, grande]) => {
      if (grande.estado.gasto.tablas.bytes === pequeno.estado.gasto.tablas.bytes) return 0;
      return grande.estado.gasto.dispersos.bytes === pequeno.estado.gasto.dispersos.bytes ? 1 : 2;
    },
    explicacion: ([pequeno, grande]) =>
      `Los conjuntos copian ${tamano(pequeno.estado.gasto.dispersos.bytes)} en las dos. Las tablas pasan de ${tamano(pequeno.estado.gasto.tablas.bytes)} a ${tamano(grande.estado.gasto.tablas.bytes)}: eran ${cifra(Math.round(razon(pequeno)))} veces más que los conjuntos y ahora son ${cifra(Math.round(razon(grande)))}. ` +
      'La fila se muda entera, también con lo que no cambia. Por eso, en un ECS de tablas, lo que se pone y se quita sin parar conviene guardarlo de otra manera: un campo que diga cuánto veneno queda, y a cero si no hay.',
  },
};

const cadaUnaDistinta: Escena = {
  id: 'cada-una-distinta',
  titulo: 'Muchas combinaciones',
  invitacion:
    'Las mismas 32 entidades y la misma consulta. En la primera historia casi todas llevan lo mismo; en la segunda están todas las mezclas. Cuenta las tablas.',
  configuracion: { ...COMUN, cuantas: 32, reparto: 'parecidas', guion: [{ tipo: 'consultar' }] },
  comparar: {
    rotulos: ['Dos combinaciones', 'Todas las mezclas'],
    configuracion: { ...COMUN, cuantas: 32, reparto: 'mezcladas', guion: [{ tipo: 'consultar' }] },
  },
  horizonte: 32,
  fotogramas: [0, 1, 32],
  prediccion: {
    pregunta:
      '¿Cuántas líneas de caché leen las tablas para encontrar a las mismas 32, con todas las mezclas?',
    opciones: ['Las mismas', 'El doble', 'Ocho veces más'],
    segun: 'las-dos-historias',
    correcta: ([pocas, muchas]) => {
      const mas =
        recorridos(muchas.estado).lineas.tablas / Math.max(1, recorridos(pocas.estado).lineas.tablas);
      if (mas < 1.5) return 0;
      return mas < 4 ? 1 : 2;
    },
    explicacion: ([pocas, muchas]) => {
      const [antes, despues] = [recorridos(pocas.estado), recorridos(muchas.estado)];
      return (
        `Pasan de ${cifra(antes.lineas.tablas)} a ${cifra(despues.lineas.tablas)}. Con ${cifra(pocas.estado.tablas.tablas.length)} tablas, las posiciones de casi todas van seguidas. Con ${cifra(muchas.estado.tablas.tablas.length)}, cada tabla tiene ${cifra(32 / muchas.estado.tablas.tablas.length)} filas y cada columna empieza una línea que no llena. ` +
        `Los conjuntos leen ${cifra(antes.lineas.dispersos)} y ${cifra(despues.lineas.dispersos)}: les da igual qué más tenga cada una.`
      );
    },
  },
};

const VIDA_Y_MUERTE: Configuracion = {
  ...COMUN,
  cuantas: 6,
  guion: [
    { tipo: 'apuntar', indice: 3 },
    { tipo: 'usar', apunte: 0 },
    { tipo: 'destruir', indice: 3 },
    { tipo: 'usar', apunte: 0 },
    { tipo: 'crear', componentes: ['posicion', 'velocidad', 'dibujo'] },
    { tipo: 'usar', apunte: 0 },
  ],
};

const quienQuedaVivo: Escena = {
  id: 'quien-queda-vivo',
  titulo: 'El misil que persigue a otro',
  invitacion:
    'Un misil se guarda a quién persigue: a la entidad 3. La destruyen, nace otra, y el misil sigue volando. Mira a quién encuentra.',
  configuracion: VIDA_Y_MUERTE,
  comparar: {
    rotulos: ['Con generación', 'Solo el índice'],
    configuracion: { ...VIDA_Y_MUERTE, bitsDeGeneracion: 0 },
  },
  horizonte: 6,
  fotogramas: [0, 3, 6],
  prediccion: {
    pregunta: '¿A quién encuentra cada misil si nace una entidad nueva justo después de destruir la 3?',
    opciones: [
      'A nadie, en los dos casos: la 3 ya no existe',
      'El que guarda la generación, a nadie; el otro, a la recién nacida',
      'Los dos, a la recién nacida',
    ],
    segun: 'las-dos-historias',
    correcta: ([con, sin]) => {
      const [suyo, otro] = [con.estado.ultimoUso?.destino, sin.estado.ultimoUso?.destino];
      if (suyo === 'otra') return 2;
      return otro === 'otra' ? 1 : 0;
    },
    explicacion: ([con]) => {
      const nueva = con.estado.entidades.lista.find(({ indice }) => indice === 3);
      return (
        `La nueva ocupa el índice 3, porque el último que se suelta es el primero que se vuelve a dar. Es la generación ${cifra(nueva?.generacion ?? 0)}, y el apunte dice la 0: con comparar los dos números, el misil sabe que su blanco ya no está. ` +
        'Con el índice solo no puede saberlo, y persigue a alguien que acaba de llegar. En una partida real, ese fallo aparece de tarde en tarde y cuesta repetirlo, porque depende de qué índice se recicle.'
      );
    },
  },
};

const VUELTA: readonly Orden[] = [
  { tipo: 'apuntar', indice: 3 },
  ...Array.from({ length: 3 }, (): readonly Orden[] => [
    { tipo: 'destruir', indice: 3 },
    { tipo: 'crear', componentes: ['posicion', 'velocidad', 'dibujo'] },
    { tipo: 'usar', apunte: 0 },
  ]).flat(),
];

const laGeneracionDaLaVuelta: Escena = {
  id: 'la-generacion-da-la-vuelta',
  titulo: 'Cuando se acaban las generaciones',
  invitacion:
    'El índice 3 se recicla una y otra vez. En la segunda historia, la generación solo tiene dos bits. Mira qué pasa la tercera vez.',
  configuracion: { ...VIDA_Y_MUERTE, guion: VUELTA },
  comparar: {
    rotulos: ['Con 12 bits', 'Con 2 bits'],
    configuracion: { ...VIDA_Y_MUERTE, guion: VUELTA, bitsDeGeneracion: 2 },
  },
  horizonte: 10,
  fotogramas: [0, 4, 10],
  prediccion: {
    pregunta: '¿Cuántas veces se puede reciclar un índice con dos bits sin que un apunte viejo se equivoque?',
    opciones: ['Ninguna', 'Dos', 'Las que haga falta'],
    segun: 'las-dos-historias',
    correcta: ([, cortos]) => (cortos.estado.ultimoUso?.destino === 'otra' ? 1 : 2),
    explicacion: ([largos]) =>
      'Dos. Con dos bits hay cuatro números, y EnTT se reserva el que tiene todos los bits a uno para decir «nadie». A la tercera, la generación vuelve a ser la 0 y el apunte da por buena a otra entidad. ' +
      `Con 12 bits hay 4095, y va por la ${cifra(largos.estado.entidades.lista.find(({ indice }) => indice === 3)?.generacion ?? 0)}. No es imposible acabarlas: a un índice que se recicle en cada fotograma, a 60 por segundo, le duran 68 segundos.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tus entidades',
  invitacion:
    'Pon, quita, crea, destruye y consulta. Busca un cambio en el que las tablas copien menos bytes que los conjuntos.',
  configuracion: {
    ...COMUN,
    cuantas: 16,
    consulta: ['posicion', 'velocidad'],
    grupo: true,
    guion: [{ tipo: 'consultar' }, { tipo: 'rafaga', cambios: 5 }, { tipo: 'consultar' }],
  },
  horizonte: 40,
  fotogramas: [0, 10],
};

export const escenas: readonly [Escena, ...Escena[]] = [
  laMudanza,
  consultarTres,
  milCambios,
  cadaUnaDistinta,
  quienQuedaVivo,
  laGeneracionDaLaVuelta,
  libre,
];
