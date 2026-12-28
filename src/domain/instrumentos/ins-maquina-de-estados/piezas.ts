/** Lo que se puede tocar: los tres estados, el lienzo, el ratón por dentro, lo que tiene pedido y la cuenta. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { elRaton, ESTADOS, loPedido, midenEnTotal, puntoDe, siguienteSituacion, SUCESOS } from './raton.ts';
import type { Bloque, Estado, Manera, Situacion } from './raton.ts';

export const idDeSituacion = (cual: Situacion): IdPieza => `maquina/${cual}`;
export const piezas = (): readonly IdPieza[] => ['maquina', 'lienzo', 'raton', 'pedido', 'peticiones'];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;

export const NOMBRE: Readonly<Record<Manera, string>> = {
  switch: 'Un switch',
  objetos: 'Un objeto por estado',
  fijos: 'Los tres dentro',
  variant: 'std::variant',
};
const COMO: Readonly<Record<Manera, string>> = {
  switch:
    'Los campos de todos los estados están siempre, aunque solo uno valga. Nada impide leer los que no tocan.',
  objetos:
    'Guarda un puntero, y cada estado es un objeto aparte que se crea al llegar y se destruye al salir.',
  fijos:
    'Los tres estados viven aquí dentro, y un puntero dice cuál es el de ahora. Los demás conservan lo que tenían.',
  variant: 'Hay sitio para el estado más grande, y al lado se apunta cuál es. Los otros dos no existen.',
};

/* — La máquina —————————————————————————————————————————————————————————————————————— */

const SIGNIFICA: Readonly<Record<Situacion, string>> = {
  quieto: 'No hay ningún botón apretado. Mover el ratón no pinta.',
  apretado: 'Se acaba de apretar, y todavía no se ha movido. No se sabe si va a ser un punto o un trazo.',
  trazando: 'Se mueve con el botón apretado, y cada posición se añade al trazo.',
};

const unEstado = ({ situacion }: Estado, cual: Situacion): PiezaViva => ({
  id: idDeSituacion(cual),
  padre: 'maquina',
  nombre: `El estado \`${cual}\``,
  valor: situacion === cual ? 'es el de ahora' : 'no es el de ahora',
  explicacion: SIGNIFICA[cual],
  partes: [],
  relaciones: [...new Set(SUCESOS.map((que) => siguienteSituacion(cual, que)))]
    .filter((otro) => otro !== cual)
    .map((otro) => ({
      tipo: 'precede',
      hacia: idDeSituacion(otro),
      explicacion: `Con «${SUCESOS.filter((que) => siguienteSituacion(cual, que) === otro).join('» o «')}».`,
    })),
});

/* — La memoria —————————————————————————————————————————————————————————————————————— */

/** Lo que hay en los campos que tienen algo, con lo que no vale entre paréntesis. */
const loEscrito = ({ campos }: Bloque): string =>
  campos
    .filter(({ valor }) => valor !== '')
    .map(({ nombre, valor, vale }) => (vale ? `${nombre} ${valor}` : `(${nombre} ${valor})`))
    .join(', ');

function delRaton(estado: Estado): PiezaViva {
  const raton = elRaton(estado);
  const viejos = raton.campos.filter(({ valor, vale, escrito }) => valor !== '' && !vale && escrito);
  return {
    id: 'raton',
    padre: null,
    nombre: `El ratón, con ${NOMBRE[estado.manera].toLocaleLowerCase('es')}`,
    valor: loEscrito(raton),
    explicacion: COMO[estado.manera],
    cifras: [
      cifra('Mide', `${midenEnTotal(raton)} bytes`),
      cifra(
        'Escrito y sin valer',
        viejos.length === 0 ? 'nada' : viejos.map(({ nombre }) => `\`${nombre}\``).join(' y '),
      ),
    ],
    partes: [],
    relaciones:
      loPedido(estado).length === 0
        ? []
        : [{ tipo: 'apunta', hacia: 'pedido', explicacion: 'Lo tiene pedido aparte.' }],
  };
}

function deLoPedido(estado: Estado): PiezaViva {
  const bloques = loPedido(estado);
  return {
    id: 'pedido',
    padre: null,
    nombre: 'La memoria que tiene pedida',
    valor:
      bloques.length === 0
        ? 'ninguna'
        : bloques.map((bloque) => `${bloque.nombre}, ${midenEnTotal(bloque)} bytes`).join('; '),
    explicacion:
      'El vector de puntos nace con sitio para dos. Cuando no cabe otro, pide el doble y copia los que había.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { situacion, hechos, peticiones, vector } = estado;
  switch (id) {
    case 'maquina':
      return {
        id,
        padre: null,
        nombre: 'La máquina de estados',
        valor: situacion,
        explicacion:
          'Lo que hace cada suceso depende del estado en que llegue. Los que no llevan a ninguno no cambian nada.',
        termino: 'maquina-de-estados',
        partes: ESTADOS.map(idDeSituacion),
        relaciones: [],
      };
    case 'lienzo': {
      const { x, y } = puntoDe(estado);
      return {
        id,
        padre: null,
        nombre: 'El lienzo',
        valor: hechos.length === 0 ? 'vacío' : cuantos(hechos.length, 'trazo', 'trazos'),
        explicacion: 'Un trazo se apunta al soltar. Con Escape se abandona, y no queda nada.',
        cifras: [
          cifra('El ratón está en', `${x}, ${y}`),
          cifra('Puntos del trazo a medias', String(situacion === 'trazando' ? vector.puntos.length : 0)),
        ],
        partes: [],
        relaciones: [],
      };
    }
    case 'raton':
      return delRaton(estado);
    case 'pedido':
      return deLoPedido(estado);
    case 'peticiones':
      return {
        id,
        padre: null,
        nombre: 'Peticiones de memoria',
        valor: String(peticiones),
        explicacion: 'Desde que se creó el ratón, sin contar las de crearlo.',
        partes: [],
        relaciones: [],
      };
    default: {
      const cual = ESTADOS.find((uno) => idDeSituacion(uno) === id);
      return cual === undefined ? null : unEstado(estado, cual);
    }
  }
}
