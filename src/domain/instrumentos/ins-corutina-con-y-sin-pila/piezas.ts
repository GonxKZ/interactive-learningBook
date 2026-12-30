/** Las piezas: las funciones del programa, la pila de cada máquina con sus marcos, el montón y lo que se recibe. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { CONSUMIDOR, cadenaDe, sabeParar } from './corutina.ts';
import type { Estado, Maquina } from './corutina.ts';

export const idDeFuncion = (funcion: string): IdPieza => `funcion/${funcion}`;
export const idEnSuPila = (funcion: string): IdPieza => `pila-propia/${funcion}`;
export const idEnLaDelConsumidor = (funcion: string): IdPieza => `pila-del-consumidor/${funcion}`;
export const idEnElMonton = (funcion: string): IdPieza => `monton/${funcion}`;

/** El consumidor de la máquina con pila, que está en otra. El de la otra máquina es un marco más de la suya. */
export const CONSUMIDOR_CON_PILA: IdPieza = 'consumidor-con-pila';

const SITIOS = ['pila-propia', 'pila-del-consumidor', 'monton', 'con-recibe', 'sin-recibe'] as const;
type Sitio = (typeof SITIOS)[number];

export const piezas = (estado: Estado): readonly IdPieza[] => [
  ...cadenaDe(estado).map(idDeFuncion),
  CONSUMIDOR_CON_PILA,
  ...SITIOS,
];

export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...piezas(estado),
  ...estado.con.marcos.map(idEnSuPila),
  ...[CONSUMIDOR, ...estado.sin.marcos].map(idEnLaDelConsumidor),
  ...estado.sin.objetos.map(idEnElMonton),
];

const cuantos = (numero: number, uno: string, varios: string, ninguno: string): string =>
  numero === 0 ? ninguno : `${numero} ${numero === 1 ? uno : varios}`;

/* — Las funciones ————————————————————————————————————————————————————————— */

function piezaDeFuncion(estado: Estado, funcion: string): PiezaViva {
  const cadena = cadenaDe(estado);
  const llamada = cadena[cadena.indexOf(funcion) + 1];
  const para = sabeParar(estado, funcion);
  const hace =
    llamada === undefined
      ? 'Es la que tiene dentro el `ceder`.'
      : para
        ? `Llama a \`${llamada}\` y espera a que acabe, aunque se pare por el camino.`
        : `Llama a \`${llamada}\` como a cualquier función.`;
  return {
    id: idDeFuncion(funcion),
    padre: null,
    nombre: `\`${funcion}\``,
    valor: para ? 'corutina' : 'función corriente',
    explicacion: para
      ? `${hace} En la máquina sin pila, lo suyo se guarda en un objeto.`
      : `${hace} En la máquina con pila no hace falta cambiarla. En la otra no puede pararse.`,
    partes: [],
    relaciones: [],
  };
}

/* — Los marcos y los objetos ————————————————————————————————————————————————— */

/** Cómo va una llamada: la que se ejecuta, las que esperan a otra o están paradas, y la que ha fallado. */
export const comoVa = (
  { corre, fallo }: Maquina,
  funcion: string,
): 'en marcha' | 'a medias' | 'no puede parar' | 'no puede esperar' => {
  if (fallo?.en === funcion) return fallo.porque === 'no-puede-parar' ? 'no puede parar' : 'no puede esperar';
  return corre === funcion ? 'en marcha' : 'a medias';
};

const piezaDeMarco = (maquina: Maquina, funcion: string, padre: Sitio, explicacion: string): PiezaViva => ({
  id: `${padre}/${funcion}`,
  padre,
  nombre: funcion === CONSUMIDOR ? 'El marco del consumidor' : `El marco de \`${funcion}\``,
  valor: comoVa(maquina, funcion),
  explicacion,
  partes: [],
  relaciones: [],
});

function piezaDeObjeto({ sin }: Estado, funcion: string): PiezaViva {
  const siguiente = sin.objetos[sin.objetos.indexOf(funcion) + 1];
  const relaciones: readonly RelacionViva[] =
    siguiente === undefined
      ? []
      : [{ tipo: 'espera', hacia: idEnElMonton(siguiente), explicacion: 'No sigue hasta que acabe esa.' }];
  return {
    id: idEnElMonton(funcion),
    padre: 'monton',
    nombre: `El objeto de \`${funcion}\``,
    valor: sin.marcos.includes(funcion) ? 'en uso' : 'guarda por dónde iba',
    explicacion:
      'Tiene las variables que harán falta y el sitio por el que seguir. Está en el montón, así que da igual lo que haga el consumidor con su pila.',
    partes: [],
    relaciones,
  };
}

/* — Los sitios ——————————————————————————————————————————————————————————— */

function piezaDeSitio(estado: Estado, id: Sitio): PiezaViva {
  const { con, sin, paso } = estado;
  const comun = { id, padre: null, relaciones: [] };
  switch (id) {
    case 'pila-propia':
      return {
        ...comun,
        nombre: 'La pila de la corutina',
        valor:
          paso === 0
            ? 'sin crear'
            : con.acabada
              ? 'liberada'
              : cuantos(con.marcos.length, 'marco', 'marcos', 'vacía'),
        explicacion:
          'Es suya y nadie la toca mientras está parada. Hay que reservarla antes de saber cuántas funciones se van a llamar, y por eso casi toda está sin usar.',
        partes: con.marcos.map(idEnSuPila),
      };
    case 'pila-del-consumidor':
      return {
        ...comun,
        nombre: 'La pila del consumidor',
        valor: cuantos(sin.marcos.length + 1, 'marco', 'marcos', 'vacía'),
        explicacion:
          'La corutina sin pila la usa mientras se ejecuta. Al pararse tiene que dejarla como estaba, porque el consumidor va a seguir en ella.',
        partes: [CONSUMIDOR, ...sin.marcos].map(idEnLaDelConsumidor),
      };
    case 'monton':
      return {
        ...comun,
        nombre: 'El montón',
        valor: cuantos(sin.objetos.length, 'objeto', 'objetos', 'nada'),
        explicacion:
          'Aquí está lo que se conserva en la máquina sin pila, un objeto por cada función que sabe parar. Son las mismas variables que en la otra, cada una por su lado.',
        partes: sin.objetos.map(idEnElMonton),
      };
    case 'con-recibe':
    case 'sin-recibe': {
      const maquina = id === 'con-recibe' ? con : sin;
      return {
        ...comun,
        nombre: id === 'con-recibe' ? 'Lo que llega, con pila' : 'Lo que llega, sin pila',
        valor: maquina.recibido.length === 0 ? 'nada' : maquina.recibido.join(' y '),
        explicacion:
          id === 'con-recibe'
            ? 'Para que salga un valor basta con cambiar de pila, haya las llamadas que haya.'
            : 'Para que salga un valor tienen que volver, una a una, todas las funciones que hay entre la que cede y el consumidor.',
        cifras: [
          {
            nombre: id === 'con-recibe' ? 'Cambios de pila por valor' : 'Funciones que vuelven por valor',
            valor: maquina.vueltas === 0 ? 'todavía ninguna' : String(maquina.vueltas),
            categoria: 'observacion',
          },
        ],
        partes: [],
      };
    }
  }
}

const EN_LA_SUYA = 'Está en la pila de la corutina. Cuando se para, se queda ahí tal cual.';
const EN_LA_DEL_OTRO =
  'Está en la pila del consumidor. Para que el consumidor siga, este marco tiene que desaparecer.';

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const sitio = SITIOS.find((uno) => uno === id);
  if (sitio !== undefined) return piezaDeSitio(estado, sitio);
  const { con, sin } = estado;
  if (id === CONSUMIDOR_CON_PILA)
    return {
      id,
      padre: null,
      nombre: 'El consumidor de la máquina con pila',
      valor: comoVa(con, CONSUMIDOR),
      explicacion: 'Tiene su propia pila, y la corutina no pone nada en ella.',
      partes: [],
      relaciones: [],
    };
  const funcion = cadenaDe(estado).find((una) => idDeFuncion(una) === id);
  if (funcion !== undefined) return piezaDeFuncion(estado, funcion);
  const enSuPila = con.marcos.find((una) => idEnSuPila(una) === id);
  if (enSuPila !== undefined) return piezaDeMarco(con, enSuPila, 'pila-propia', EN_LA_SUYA);
  if (id === idEnLaDelConsumidor(CONSUMIDOR))
    return piezaDeMarco(
      sin,
      CONSUMIDOR,
      'pila-del-consumidor',
      'Es quien hace seguir a la corutina y usa lo que le da.',
    );
  const prestado = sin.marcos.find((una) => idEnLaDelConsumidor(una) === id);
  if (prestado !== undefined) return piezaDeMarco(sin, prestado, 'pila-del-consumidor', EN_LA_DEL_OTRO);
  const objeto = sin.objetos.find((una) => idEnElMonton(una) === id);
  return objeto === undefined ? null : piezaDeObjeto(estado, objeto);
}
