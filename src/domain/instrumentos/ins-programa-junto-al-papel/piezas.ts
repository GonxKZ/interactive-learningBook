/** Lo que el lector puede señalar: la línea en marcha, las variables de cada función, la hoja y la salida. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { casillasDe, loQueToca, mostrar } from './maquina.ts';
import type { Casilla, Llamada, Lugar, Maquina, Objeto } from './maquina.ts';
import type { Estado, Fila, Particula } from './motor.ts';
import type { Orden, Programa, Tipo } from './sintaxis.ts';

const LETRAS = ['A', 'B', 'C', 'D'];

type Suelta = Pick<PiezaViva, 'id' | 'padre' | 'nombre' | 'valor' | 'explicacion'> &
  Partial<Pick<PiezaViva, 'partes' | 'relaciones'>>;

const pieza = ({ partes = [], relaciones = [], ...resto }: Suelta): PiezaViva => ({
  ...resto,
  partes,
  relaciones,
});

const idDe = ({ id }: Llamada): IdPieza => `llamada-${String(id)}`;

export const piezas = ({ maquina: { llamadas, codigo } }: Estado): readonly IdPieza[] => [
  'linea',
  ...(codigo === null ? llamadas.map(idDe) : []),
  'hoja',
  'salida',
];

const QUE_HACE: Readonly<Record<Orden['clase'], string>> = {
  crea: 'Va a aparecer una variable nueva.',
  calcula: 'Va a hacer una cuenta, a guardar un valor o a imprimir.',
  llama: 'Va a llamar a otra función, y esta se quedará esperando.',
  mira: 'Va a mirar una condición para decidir por dónde sigue.',
  devuelve: 'Va a acabar la función y a volver con quien la llamó.',
  salta: 'Sigue en otro lugar.',
  olvida: 'Se acaba un bloque.',
};

function linea({ maquina }: Estado, programa: Programa): PiezaViva {
  const toca = loQueToca(programa, maquina);
  const base = { id: 'linea', padre: null, nombre: 'La línea que toca' } as const;
  if (toca === null) {
    return maquina.problema === null
      ? pieza({ ...base, valor: 'ninguna', explicacion: 'El programa ha terminado.' })
      : pieza({
          ...base,
          valor: String(maquina.problema.linea),
          explicacion: 'Aquí se ha quedado parado el programa.',
        });
  }
  return pieza({
    ...base,
    valor: String(toca.orden.linea),
    explicacion: QUE_HACE[toca.orden.clase],
    relaciones: [
      {
        tipo: 'describe',
        hacia: idDe(toca.llamada),
        explicacion: `Es lo siguiente que hará \`${toca.llamada.funcion}\`.`,
      },
    ],
  });
}

function funcion({ maquina }: Estado, id: number, programa: Programa): PiezaViva | null {
  const lugar = maquina.llamadas.findIndex((una) => una.id === id);
  const llamada = maquina.llamadas[lugar];
  if (llamada === undefined || maquina.codigo !== null) return null;
  const dentro = maquina.llamadas[lugar + 1];
  const ordenes = programa.funciones[llamada.funcion]?.ordenes ?? [];
  // Quien espera ya apunta a lo que hará al volver, y la llamada es la orden anterior.
  const donde = String(ordenes[dentro === undefined ? llamada.orden : llamada.orden - 1]?.linea ?? 0);
  return pieza({
    id: idDe(llamada),
    padre: null,
    nombre: `\`${llamada.funcion}\``,
    valor: dentro === undefined ? `va por la línea ${donde}` : `espera en la línea ${donde}`,
    explicacion:
      dentro === undefined
        ? 'Es la función que está trabajando. Sus variables son suyas y se van con ella.'
        : 'Ha llamado a otra función. Conserva sus variables y seguirá donde estaba cuando la otra acabe.',
    partes: llamada.objetos.map((objeto) => `llamada-${objeto}`),
    relaciones:
      dentro === undefined
        ? []
        : [
            {
              tipo: 'espera',
              hacia: idDe(dentro),
              explicacion: `Hasta que \`${dentro.funcion}\` no acabe, no pasa a lo siguiente.`,
            },
          ],
  });
}

const codigo = (texto: string): string => `\`${texto}\``;

const signo = (v: number): string => (v > 0 ? `+${String(v)}` : `−${String(-v)}`);

/** Una fila de letras, con su cero escrito como en el programa y `·` donde todavía no hay nada. */
const letras = (casillas: readonly Casilla[]): string =>
  casillas
    .map((letra) => (typeof letra === 'number' ? String.fromCharCode(letra) : '·'))
    .join('')
    .replaceAll('\0', String.raw`\0`);

function valorDeTrozo(objetos: Maquina['objetos'], tipo: Tipo, casillas: readonly Casilla[]): string {
  if (casillas.every((casilla) => casilla === 'sin-valor')) return 'sin valor';
  if (tipo.clase === 'array') {
    return tipo.de.clase === 'char' ? codigo(letras(casillas)) : `${String(tipo.cuantos)} partículas`;
  }
  const [x = 'sin-valor', v] = casillas;
  if (tipo.clase === 'struct') return `casilla ${mostrar(objetos, tipo, x)}, velocidad ${signo(Number(v))}`;
  return codigo(mostrar(objetos, tipo, x));
}

const QUE_ES: Readonly<Record<Tipo['clase'], string>> = {
  int: 'Un número entero, positivo o negativo. Ocupa 4 bytes.',
  unsigned: 'Un entero que nunca es negativo. Ocupa 4 bytes.',
  double: 'Un número con decimales. Ocupa 8 bytes.',
  char: 'Una letra. Ocupa 1 byte.',
  void: 'Nada.',
  puntero: 'Guarda el lugar de otra variable. Ocupa 8 bytes.',
  struct: 'Una partícula, con sus dos números seguidos. Ocupa 8 bytes.',
  array: 'Varios elementos iguales, uno detrás de otro.',
};

/** La pieza que hay en un lugar de la memoria: la partícula entera si el puntero lleva a una. */
export function piezaEn(
  objetos: Maquina['objetos'],
  { objeto, casilla }: Lugar,
  hacia: Tipo,
): IdPieza | null {
  const tipo = objetos[objeto]?.tipo;
  if (tipo === undefined) return null;
  if (tipo.clase !== 'array') return `llamada-${objeto}`;
  const cuantas = casillasDe(tipo.de);
  const elemento = `llamada-${objeto}/${String(Math.floor(casilla / cuantas))}`;
  if (tipo.de.clase !== 'struct' || hacia.clase === 'struct') return elemento;
  return `${elemento}/${tipo.de.miembros[casilla % cuantas] ?? ''}`;
}

interface Trozo {
  readonly tipo: Tipo;
  readonly desde: number;
  readonly nombre: string;
}

/** El trozo de una variable al que lleva un camino: `2/v` es la velocidad del tercer elemento. */
function bajar(objeto: Objeto, camino: readonly string[]): Trozo | null {
  let trozo: Trozo = { tipo: objeto.tipo, desde: 0, nombre: objeto.nombre };
  for (const parte of camino) {
    const { tipo, desde, nombre } = trozo;
    if (tipo.clase === 'array') {
      const cual = Number(parte);
      if (!/^\d+$/u.test(parte) || cual >= tipo.cuantos) return null;
      trozo = {
        tipo: tipo.de,
        desde: desde + cual * casillasDe(tipo.de),
        nombre: `${nombre}[${parte}]`,
      };
    } else if (tipo.clase === 'struct') {
      const cual = tipo.miembros.indexOf(parte);
      if (cual === -1) return null;
      trozo = { tipo: { clase: 'int' }, desde: desde + cual, nombre: `${nombre}.${parte}` };
    } else return null;
  }
  return trozo;
}

/** Los nombres de lo que hay justo dentro de un trozo. */
function dentroDe(tipo: Tipo): readonly string[] {
  if (tipo.clase === 'struct') return tipo.miembros;
  return tipo.clase === 'array' ? Array.from({ length: tipo.cuantos }, (_, cual) => String(cual)) : [];
}

function variable({ maquina }: Estado, id: IdPieza): PiezaViva | null {
  const [llamada = '', nombre = '', ...camino] = id.split('/');
  const numero = llamada.replace('llamada-', '');
  const duena = maquina.llamadas.find((una) => String(una.id) === numero);
  const objeto = maquina.objetos[`${numero}/${nombre}`];
  if (duena === undefined || objeto === undefined || maquina.codigo !== null) return null;
  const trozo = bajar(objeto, camino);
  if (trozo === null) return null;
  const { tipo, desde } = trozo;
  const casillas = objeto.casillas.slice(desde, desde + casillasDe(tipo));
  const [primera] = casillas;
  const apuntada =
    tipo.clase === 'puntero' && typeof primera === 'object' && primera.hacia !== null
      ? piezaEn(maquina.objetos, primera.hacia, tipo.hacia)
      : null;
  const letra = tipo.clase === 'struct' ? LETRAS[Number(camino[0])] : undefined;
  const rotulo = camino.length === 0 ? ` de \`${duena.funcion}\`` : '';
  return pieza({
    id,
    padre: id.slice(0, id.lastIndexOf('/')),
    nombre: `\`${trozo.nombre}\`${letra === undefined ? rotulo : `, la partícula ${letra}`}`,
    valor: valorDeTrozo(maquina.objetos, tipo, casillas),
    explicacion: QUE_ES[tipo.clase],
    partes: dentroDe(tipo).map((parte) => `${id}/${parte}`),
    relaciones:
      apuntada === null
        ? []
        : [{ tipo: 'apunta', hacia: apuntada, explicacion: 'Siguiéndolo se llega hasta ahí.' }],
  });
}

const vaHacia = ({ x, v }: Particula, lugar: number): string =>
  `${LETRAS[lugar] ?? '?'} está en ${String(x)} y va a la ${v > 0 ? 'derecha' : 'izquierda'}.`;

const fila = ({ t, dibujo, particulas }: Fila): PiezaViva =>
  pieza({
    id: `hoja/${String(t)}`,
    padre: 'hoja',
    nombre: `Fila de \`t = ${String(t)}\``,
    valor: codigo(dibujo),
    explicacion: particulas.map(vaHacia).join(' '),
  });

function hoja({ hoja: filas }: Estado): PiezaViva {
  const cuantas = filas.length === 1 ? '1 fila' : `${String(filas.length)} filas`;
  return pieza({
    id: 'hoja',
    padre: null,
    nombre: 'La hoja',
    valor: filas.length === 0 ? 'en blanco' : cuantas,
    explicacion: 'La cuenta hecha a mano. Gana una fila cada vez que el programa imprime la suya.',
    partes: filas.map(({ t }) => `hoja/${String(t)}`),
  });
}

function salida({ maquina: { escrito } }: Estado): PiezaViva {
  const ultima = escrito.split('\n').findLast((una) => una !== '');
  return pieza({
    id: 'salida',
    padre: null,
    nombre: 'Lo que ha escrito el programa',
    valor: ultima === undefined ? 'nada todavía' : codigo(ultima),
    explicacion: 'Todo lo que `printf` ha mandado a la pantalla. Aquí se lee la última línea.',
  });
}

export function examinar(estado: Estado, id: IdPieza, programa: Programa): PiezaViva | null {
  if (id === 'linea') return linea(estado, programa);
  if (id === 'hoja') return hoja(estado);
  if (id === 'salida') return salida(estado);
  const [, deLaHoja] = /^hoja\/(\d+)$/u.exec(id) ?? [];
  if (deLaHoja !== undefined) {
    const encontrada = estado.hoja[Number(deLaHoja)];
    return encontrada === undefined ? null : fila(encontrada);
  }
  const [, llamada] = /^llamada-(\d+)$/u.exec(id) ?? [];
  return llamada === undefined ? variable(estado, id) : funcion(estado, Number(llamada), programa);
}
