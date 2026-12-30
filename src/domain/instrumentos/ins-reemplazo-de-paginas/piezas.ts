/** Lo que se puede tocar: lo que se pide, los marcos con sus páginas, los del informe, el disco y las cuentas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { PAGINAS } from './peticiones.ts';
import type { Peticion } from './peticiones.ts';
import { aguanta, dondeEsta, esLru2, laCola, lecturasDe, lecturasDeLa } from './reserva.ts';
import type { Estado, Pagina, Politica } from './reserva.ts';

export const idDePagina = (pagina: number): IdPieza => `marcos/pagina-${pagina}`;
export const idEnElDisco = (pagina: number): IdPieza => `disco/pagina-${pagina}`;
const TODAS = Array.from({ length: PAGINAS }, (_, i) => i + 1);
export const piezas = ({ suyos }: Estado): readonly IdPieza[] => [
  'peticion',
  'marcos',
  ...(suyos > 0 ? ['suyos'] : []),
  'disco',
  'cuentas',
];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
export const cuantas = (cuenta: number, una: string, varias: string): string =>
  `${cuenta} ${cuenta === 1 ? una : varias}`;

export const NOMBRE: Readonly<Record<Politica, string>> = {
  lru: 'LRU',
  clock: 'CLOCK',
  lru2: 'LRU-2',
  'lru2-recuerda': 'LRU-2 que recuerda',
  'dos-listas': 'Dos listas',
};

const REGLA: Readonly<Record<Politica, string>> = {
  lru: 'Se va la que lleva más tiempo sin usarse. No mira cuántas veces se ha usado.',
  clock:
    'Al usar una se le pone una marca. La manecilla quita las que encuentra, y echa a la primera que no la tiene.',
  lru2: 'Mira cuándo fue el penúltimo uso. Las que solo se han usado una vez no lo tienen, y se van primero.',
  'lru2-recuerda':
    'Como LRU-2, y además se acuerda de cuándo se usaron las que ya no están. Si una vuelve, no parece nueva.',
  'dos-listas':
    'Las nuevas están de paso, y solo se echa de esas. La que se vuelve a usar se queda en la otra lista.',
};

/* — Lo que se pide —————————————————————————————————————————————————————————————————— */

export const QUIEN: Readonly<Record<Peticion['de'], string>> = { listas: 'una lista', informe: 'el informe' };

function laPeticion({ atendidas, pendientes }: Estado): PiezaViva {
  const ultima = atendidas.at(-1);
  const [otra] = pendientes;
  return {
    id: 'peticion',
    padre: null,
    nombre: 'La última petición',
    valor:
      ultima === undefined
        ? 'todavía ninguna'
        : `${atendidas.length}.ª: la ${ultima.pagina}, ${ultima.leida ? 'del disco' : 'que ya estaba'}`,
    explicacion:
      'Las listas de pasajeros piden siempre las mismas pocas páginas. Un informe lee la tabla entera, una vez cada una.',
    cifras: [
      ...(ultima === undefined ? [] : [cifra('La pide', QUIEN[ultima.de])]),
      cifra('Quedan', String(pendientes.length)),
      ...(otra === undefined ? [] : [cifra('La siguiente', `la ${otra.pagina}`)]),
    ],
    partes: [],
    relaciones: [],
  };
}

/* — Los marcos —————————————————————————————————————————————————————————————————————— */

/** Lo que hace que se quede o que se vaya, según lo que mire cada política. */
function porQue(estado: Estado, pagina: Pagina): string {
  const { politica } = estado;
  if (politica === 'clock')
    return pagina.marcada
      ? 'Tiene marca. La manecilla se la quitará al pasar, y no se irá hasta que vuelva a encontrarla sin ella.'
      : 'No tiene marca. Si la manecilla llega antes de que se vuelva a usar, se va.';
  if (esLru2(politica))
    return pagina.penultimo === null
      ? 'Solo se ha usado una vez, así que está entre las primeras en irse.'
      : `Su penúltimo uso fue en la petición ${pagina.penultimo}, y eso es lo que se compara.`;
  if (politica === 'dos-listas')
    return pagina.fija
      ? 'Se ha vuelto a pedir estando aquí, y ya no está de paso.'
      : 'Está de paso. Si no se vuelve a pedir pronto, se irá.';
  return `Se usó en la petición ${pagina.ultimo}. Solo cuenta eso.`;
}

function deLaPagina(estado: Estado, pagina: Pagina): PiezaViva {
  const sitio = laCola(estado).findIndex((una) => una.pagina === pagina.pagina) + 1;
  return {
    id: idDePagina(pagina.pagina),
    padre: 'marcos',
    nombre: `La página ${pagina.pagina}`,
    valor: `${cuantas(pagina.veces, 'uso', 'usos')}, ${sitio === 1 ? 'la primera en irse' : `la ${sitio}.ª en irse`}${aguanta(estado, pagina) ? ', de las que aguantan' : ''}`,
    explicacion: porQue(estado, pagina),
    cifras: [
      cifra('La pidió', QUIEN[pagina.de]),
      cifra('Último uso', `petición ${pagina.ultimo}`),
      cifra('El anterior', pagina.penultimo === null ? 'no tiene' : `petición ${pagina.penultimo}`),
    ],
    partes: [],
    relaciones: [],
  };
}

function losMarcos(estado: Estado): PiezaViva {
  const { politica, dentro, marcos } = estado;
  return {
    id: 'marcos',
    padre: null,
    nombre: `Los marcos, con ${NOMBRE[politica]}`,
    valor: `${dentro.length} de ${marcos} ocupados`,
    explicacion: REGLA[politica],
    termino: 'buffer-pool',
    partes: dentro.map(({ pagina }) => idDePagina(pagina)),
    relaciones: [],
  };
}

/* — En el disco ———————————————————————————————————————————————————————————————————— */

const ADEMAS = {
  memoria: 'y también en la memoria',
  recuerdo: 'y se recuerda cuándo se usó',
  disco: 'y en ningún otro sitio',
} as const;
const SI_SE_PIDE = {
  memoria: 'Si alguien la pide ahora, no hay que venir hasta aquí.',
  recuerdo: 'Si alguien la pide hay que leerla, y al volver no parecerá nueva.',
  disco: 'Si alguien la pide hay que leerla, y para hacerle sitio puede que se vaya otra.',
} as const;

const enElDisco = (estado: Estado, pagina: number): PiezaViva => ({
  id: idEnElDisco(pagina),
  padre: 'disco',
  nombre: `La página ${pagina}, en el disco`,
  valor: `está aquí, ${ADEMAS[dondeEsta(estado, pagina)]}`,
  explicacion: SI_SE_PIDE[dondeEsta(estado, pagina)],
  cifras: [cifra('Se ha leído', cuantas(lecturasDeLa(estado, pagina), 'vez', 'veces'))],
  partes: [],
  relaciones: [],
});

/* — El disco y las cuentas ——————————————————————————————————————————————————————————— */

const escritas = (paginas: readonly (number | string)[]): string =>
  paginas.length === 0 ? 'ninguna' : paginas.join(', ');

function lasCuentas(estado: Estado): PiezaViva {
  const [listas, informe] = [lecturasDe(estado, 'listas'), lecturasDe(estado, 'informe')];
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Lo que se ha leído del disco',
    valor: `las listas ${listas.leidas} de ${listas.pedidas}${informe.pedidas > 0 ? `, y el informe ${informe.leidas} de ${informe.pedidas}` : ''}`,
    explicacion:
      'El informe va a leer todas las suyas del disco, haga lo que haga la política. Lo que cambia es cuántas tienen que volver a leer las listas.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'peticion':
      return laPeticion(estado);
    case 'marcos':
      return losMarcos(estado);
    case 'disco':
      return {
        id,
        padre: null,
        nombre: 'El archivo, en el disco',
        valor: `${PAGINAS} páginas, ${estado.dentro.length + estado.delInforme.length} también en la memoria`,
        explicacion: 'Aquí están todas siempre. Leer una tarda miles de veces más que mirar en un marco.',
        cifras:
          estado.politica === 'lru2-recuerda'
            ? [cifra('Se acuerda de', escritas(Object.keys(estado.recuerdo)))]
            : [],
        partes: TODAS.map(idEnElDisco),
        relaciones: [],
      };
    case 'cuentas':
      return lasCuentas(estado);
    case 'suyos':
      return estado.suyos === 0
        ? null
        : {
            id,
            padre: null,
            nombre: 'Los marcos del informe',
            valor: escritas(estado.delInforme),
            explicacion:
              'El informe da vueltas en ellos. Por muchas páginas que lea, no echa a las de los demás.',
            partes: [],
            relaciones: [],
          };
    default: {
      const pagina = estado.dentro.find((una) => idDePagina(una.pagina) === id);
      if (pagina !== undefined) return deLaPagina(estado, pagina);
      const suya = TODAS.find((una) => idEnElDisco(una) === id);
      return suya === undefined ? null : enElDisco(estado, suya);
    }
  }
}
