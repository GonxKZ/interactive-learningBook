/**
 * Lo que se puede señalar en cada instante. Hay dos cuentas: la de C, con los objetos y los punteros, y la
 * de glibc, con los bloques, su cabecera y sus bytes, las listas de libres y la cima.
 */
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { autorDe, leerByte, leerCabecera, listasConBloques, tamanoDeBloque } from './glibc.ts';
import type { Autor, Cabecera, ListaDeLibres, Monton } from './glibc.ts';
import type { Estado, Objeto } from './maquina.ts';
import { textoDe } from './programa.ts';
import type { Programa } from './programa.ts';

const PALABRA = 8;
const TABLA_DE_LISTAS = 768;

/* Cómo se dicen los números. */

const enHexadecimal = (numero: number | bigint): string => `0x${numero.toString(16)}`;

/** Los de cinco cifras o más llevan un espacio cada tres. */
function enCifras(numero: number | bigint): string {
  const cifras = String(numero);
  return cifras.length < 5 ? cifras : cifras.replace(/\B(?=(?:\d{3})+$)/gu, '\u202f');
}

const enBytes = (cuantos: number | bigint): string =>
  Number(cuantos) === 1 ? '1 byte' : `${enCifras(cuantos)} bytes`;

const ENUMERACION = new Intl.ListFormat('es');
const enumerar = (cosas: readonly string[]): string => ENUMERACION.format(cosas);

/* Los bloques, que son lo que tienen en común las dos cuentas. */

interface Bloque {
  readonly en: number;
  /** Bytes para quien lo pide, contando los que sobran por redondear. */
  readonly caben: number;
  /** Los objetos que ha tenido dentro, del primero al último. */
  readonly inquilinos: readonly Objeto[];
}

function bloquesDe({ objetos }: Estado): readonly Bloque[] {
  const bloques = new Map<number, Bloque>();
  for (const objeto of objetos) {
    const antes = bloques.get(objeto.en);
    bloques.set(objeto.en, {
      en: objeto.en,
      caben: antes?.caben ?? tamanoDeBloque(objeto.bytes) - PALABRA,
      inquilinos: [...(antes?.inquilinos ?? []), objeto],
    });
  }
  return [...bloques.values()].sort((uno, otro) => uno.en - otro.en);
}

const idDeBloque = (en: number): string => `bloque-${en.toString(16)}`;
const idDeObjeto = (id: number): string => `objeto-${String(id + 1)}`;
const idDeLista = (tamano: number): string => `lista-${String(tamano)}`;
/** `a` y `A` son dos variables, así que lo que no es una minúscula o una cifra se cambia por su código. */
const idDePuntero = (variable: string): string =>
  `puntero-${variable.replaceAll(/[^a-z\d]/gu, (signo) => `-${String(signo.codePointAt(0))}`)}`;

const deC = { padre: null, relaciones: [], categoria: 'norma' } as const;

/* La cuenta de C. */

function piezasDelPrograma(
  programa: Programa,
  { paso, fin }: Estado,
  conFalta: ReadonlySet<number>,
): readonly PiezaViva[] {
  const valorDe = (linea: number): string => {
    if (linea > paso) return linea === paso + 1 && fin === null ? 'la siguiente' : 'pendiente';
    if (linea === paso && fin !== null) return 'aquí se para';
    return conFalta.has(linea) ? 'hecha, con una falta' : 'hecha';
  };
  const lineas = textoDe(programa).map((codigo, i): PiezaViva => {
    const linea = i + 1;
    return {
      id: `programa/linea-${String(linea)}`,
      padre: 'programa',
      nombre: `Línea ${String(linea)}`,
      valor: valorDe(linea),
      explicacion: conFalta.has(linea) ? `Dice \`${codigo}\`. Aquí hay un error.` : `Dice \`${codigo}\`.`,
      partes: [],
      relaciones: [],
    };
  });
  return [
    {
      ...deC,
      id: 'programa',
      nombre: 'El programa',
      valor: `${String(paso)} de ${String(programa.length)} líneas`,
      explicacion:
        conFalta.size === 0
          ? 'Una instrucción por línea, de arriba abajo. De momento no hay ningún error.'
          : 'Ya ha cometido un error. Lo que haga desde ahí no lo garantiza nadie.',
      partes: lineas.map(({ id }) => id),
    },
    ...lineas,
  ];
}

function piezasDePunteros({ punteros, objetos }: Estado): readonly PiezaViva[] {
  const piezas = [...punteros].map(([variable, { en, objeto }]): PiezaViva => ({
    id: idDePuntero(variable),
    padre: 'punteros',
    nombre: `El puntero \`${variable}\``,
    valor: enHexadecimal(en),
    explicacion:
      objetos[objeto]?.muere === null
        ? 'Guarda una dirección, contada desde el principio del montón. El objeto del que salió existe.'
        : 'Guarda la dirección de un objeto que ya ha terminado. Es un puntero colgante, y en el número no se nota.',
    partes: [],
    relaciones: [
      { tipo: 'apunta', hacia: idDeBloque(en), explicacion: 'La dirección que guarda es la de este bloque.' },
      {
        tipo: 'necesita',
        hacia: idDeObjeto(objeto),
        explicacion: 'Solo se puede usar mientras exista este objeto.',
      },
    ],
  }));
  return [
    {
      ...deC,
      id: 'punteros',
      nombre: 'Los punteros',
      valor: piezas.length === 0 ? 'ninguno' : String(piezas.length),
      explicacion: 'Las variables del programa que guardan direcciones.',
      partes: piezas.map(({ id }) => id),
    },
    ...piezas,
  ];
}

function decirEscritos(escritos: number, bytes: number): string {
  if (escritos === 0) return 'no ha escrito nada en él';
  return escritos === bytes ? 'lo ha escrito entero' : `ha escrito ${enCifras(escritos)} de ellos`;
}

function piezaDeObjeto({ id, variable, en, bytes, nace, muere, escritos }: Objeto): PiezaViva {
  const vive = muere === null;
  return {
    id: idDeObjeto(id),
    padre: 'objetos',
    nombre: `El objeto que pidió \`${variable}\` en la línea ${String(nace)}`,
    valor: vive ? 'vivo' : `terminado en la línea ${String(muere)}`,
    explicacion: vive
      ? `Mide ${enBytes(bytes)}. El programa ${decirEscritos(escritos.size, bytes)}.`
      : 'Lo terminó `free`. Usarlo desde entonces es un error, aunque sus bytes sigan ahí.',
    cifras: [
      { nombre: 'Bytes pedidos', valor: enCifras(bytes), categoria: 'ilustracion' },
      { nombre: 'Bytes escritos', valor: enCifras(escritos.size), categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones: [
      {
        tipo: 'necesita',
        hacia: idDeBloque(en),
        explicacion: vive ? 'Vive en este bloque.' : 'Vivió en él.',
      },
    ],
  };
}

function piezasDeObjetos({ objetos }: Estado): readonly PiezaViva[] {
  const piezas = objetos.map(piezaDeObjeto);
  const vivos = objetos.filter(({ muere }) => muere === null).length;
  return [
    {
      ...deC,
      id: 'objetos',
      nombre: 'Los objetos según C',
      valor:
        objetos.length === 0
          ? 'ninguno'
          : `${String(vivos)} ${vivos === 1 ? 'vivo' : 'vivos'} de ${String(objetos.length)}`,
      explicacion:
        'Cada `malloc` crea uno y cada `free` termina uno. Esta cuenta no está escrita en la memoria, la llevan las reglas del lenguaje.',
      partes: piezas.map(({ id }) => id),
    },
    ...piezas,
  ];
}

/* La cuenta de glibc. */

function decirAutores(autores: readonly (Autor | null)[]): string {
  const lineas = [...new Set(autores.filter((autor) => typeof autor === 'number'))].sort((a, b) => a - b);
  const quienes = [
    ...(autores.includes('glibc') ? ['glibc'] : []),
    ...lineas.map((linea) => `la línea ${String(linea)}`),
  ];
  if (quienes.length === 0) return 'Nadie ha escrito aquí. Linux entrega la memoria a cero.';
  return `Lo ${quienes.length === 1 ? 'ha escrito' : 'han escrito'} ${enumerar(quienes)}.`;
}

function piezaDePalabra(monton: Monton, en: number, desde: number): PiezaViva {
  const direcciones = Array.from({ length: PALABRA }, (_, i) => en + desde + i);
  const octetos = direcciones.map((direccion) => leerByte(monton, direccion));
  const seVe = (octeto: number): boolean => octeto > 0x20 && octeto < 0x7f && octeto !== 0x60;
  const letras = octetos.map((octeto) => (seVe(octeto) ? String.fromCodePoint(octeto) : '·')).join('');
  return {
    id: `${idDeBloque(en)}/${String(desde)}`,
    padre: idDeBloque(en),
    nombre: `Bytes ${String(desde)} a ${String(desde + PALABRA - 1)} de ${enHexadecimal(en)}`,
    valor: `\`${octetos.map((octeto) => octeto.toString(16).padStart(2, '0')).join(' ')}\``,
    explicacion: `En letras, \`${letras}\`. ${decirAutores(direcciones.map((direccion) => autorDe(monton, direccion)))}`,
    partes: [],
    relaciones: [],
  };
}

/** Lo que afirma la cabecera, dicho en una frase. */
const decirCabecera = ({ tamano, anteriorOcupado, pedidoConMmap, deOtraArena }: Cabecera): string =>
  enumerar([
    `que el bloque mide ${enBytes(tamano)}`,
    ...(anteriorOcupado ? ['que el de antes está ocupado'] : []),
    ...(pedidoConMmap ? ['que se pidió con `mmap`'] : []),
    ...(deOtraArena ? ['que es de otra arena'] : []),
  ]);

function piezaDeCabecera(monton: Monton, { en, caben }: Bloque): PiezaViva {
  const cabecera = leerCabecera(monton, en);
  const deVerdad = caben + PALABRA;
  const sana = cabecera.valor === BigInt(deVerdad + 1);
  return {
    id: `${idDeBloque(en)}/cabecera`,
    padre: idDeBloque(en),
    nombre: `La cabecera de ${enHexadecimal(en)}`,
    valor: `\`${enHexadecimal(cabecera.valor)}\``,
    explicacion: `En ella lee glibc ${decirCabecera(cabecera)}. ${
      sana ? 'Es lo que escribió al crearlo.' : `La han pisado, porque en realidad mide ${enBytes(deVerdad)}.`
    }`,
    partes: [],
    relaciones: [
      { tipo: 'describe', hacia: idDeBloque(en), explicacion: 'Dice cuánto mide, y `free` se lo cree.' },
    ],
  };
}

function piezasDeBloque(
  monton: Monton,
  bloque: Bloque,
  listas: readonly ListaDeLibres[],
): readonly PiezaViva[] {
  const { en, caben, inquilinos } = bloque;
  const cabecera = piezaDeCabecera(monton, bloque);
  const palabras = Array.from({ length: Math.ceil(caben / PALABRA) }, (_, i) =>
    piezaDePalabra(monton, en, i * PALABRA),
  );
  const duenos = inquilinos.filter(({ muere }) => muere === null).map(({ variable }) => `\`${variable}\``);
  const todos = inquilinos.map(({ variable }) => `\`${variable}\``);
  return [
    {
      id: idDeBloque(en),
      padre: 'monton',
      nombre: `El bloque de ${enHexadecimal(en)}`,
      valor: duenos.length === 0 ? 'libre' : `de ${enumerar(duenos)}`,
      explicacion: `Mide ${enBytes(caben + PALABRA)}, ocho de cabecera y ${enCifras(caben)} para quien lo pide. ${
        todos.length === 1
          ? `Solo lo ha tenido ${enumerar(todos)}.`
          : `Lo han tenido, por orden, ${enumerar(todos)}.`
      }`,
      partes: [cabecera.id, ...palabras.map(({ id }) => id)],
      relaciones: listas
        .filter(({ bloques }) => bloques.includes(en))
        .map(({ tamano }): RelacionViva => ({
          tipo: 'espera',
          hacia: idDeLista(tamano),
          explicacion: 'Está en ella hasta que alguien pida ese tamaño.',
        })),
    },
    cabecera,
    ...palabras,
  ];
}

function piezaDeLista({ tamano, bloques, rota }: ListaDeLibres, conocidos: ReadonlySet<number>): PiezaViva {
  const cadena = [...bloques.map(enHexadecimal), ...(rota ? ['?'] : [])].join(' → ');
  return {
    id: idDeLista(tamano),
    padre: 'monton',
    nombre: `La lista de los bloques de ${enBytes(tamano)}`,
    valor: cadena,
    explicacion: rota
      ? 'El último enlace no lleva a otro bloque libre. Alguien ha escrito en un bloque ya liberado, o lo ha liberado dos veces.'
      : 'El primero es el que `malloc` entregará antes. Cada bloque libre guarda dentro la dirección del siguiente.',
    partes: [],
    relaciones: bloques
      .filter((en) => conocidos.has(en))
      .map((en): RelacionViva => ({
        tipo: 'apunta',
        hacia: idDeBloque(en),
        explicacion: 'Este bloque está en ella.',
      })),
  };
}

function piezaDeLaCima(monton: Monton, cima: number): PiezaViva {
  return {
    id: 'cima',
    padre: 'monton',
    nombre: 'La cima',
    valor: enBytes(leerCabecera(monton, cima + 2 * PALABRA).tamano),
    explicacion: 'Lo que glibc cree que queda sin repartir. De aquí se cortan los bloques nuevos.',
    partes: [],
    relaciones: [],
  };
}

function piezaDeLaTabla(listas: readonly ListaDeLibres[]): PiezaViva {
  return {
    id: 'tabla-de-listas',
    padre: 'monton',
    nombre: 'La tabla de las listas',
    valor: enBytes(TABLA_DE_LISTAS),
    explicacion:
      'La guarda glibc en un bloque del propio montón, que pidió con el primer `free`. Hay una lista por cada tamaño.',
    partes: [],
    relaciones: listas.map(({ tamano }): RelacionViva => ({
      tipo: 'posee',
      hacia: idDeLista(tamano),
      explicacion: 'Guarda la dirección del primero.',
    })),
  };
}

function piezasDelMonton(estado: Estado): readonly PiezaViva[] {
  const { monton } = estado;
  const bloques = bloquesDe(estado);
  const listas = listasConBloques(monton);
  const conocidos = new Set(bloques.map(({ en }) => en));
  const dentro = [
    ...bloques.flatMap((bloque) => piezasDeBloque(monton, bloque, listas)),
    ...(monton.listas === null ? [] : [piezaDeLaTabla(listas)]),
    ...listas.map((lista) => piezaDeLista(lista, conocidos)),
    ...(monton.cima === null ? [] : [piezaDeLaCima(monton, monton.cima)]),
  ];
  return [
    {
      ...deC,
      categoria: 'implementacion',
      id: 'monton',
      nombre: 'El montón según glibc',
      valor: enBytes(monton.delSistema),
      explicacion:
        'La memoria que glibc ha pedido al sistema y reparte en bloques. De los objetos de C no sabe nada.',
      partes: dentro.filter(({ padre }) => padre === 'monton').map(({ id }) => id),
    },
    ...dentro,
  ];
}

/** Todas las piezas que hay después de ejecutar una línea, por su identificador. */
export function piezasDe(
  programa: Programa,
  estados: readonly Estado[],
  paso: number,
): ReadonlyMap<string, PiezaViva> {
  const estado = estados[paso];
  if (estado === undefined) return new Map();
  const conFalta = new Set(
    estados.slice(0, paso + 1).flatMap((uno) => (uno.faltas.length > 0 ? [uno.paso] : [])),
  );
  const piezas = [
    ...piezasDelPrograma(programa, estado, conFalta),
    ...piezasDePunteros(estado),
    ...piezasDeObjetos(estado),
    ...piezasDelMonton(estado),
  ];
  return new Map(piezas.map((pieza) => [pieza.id, pieza]));
}
