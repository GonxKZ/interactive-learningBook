/** Las piezas de la mesa: cada franja, sus bloques de memoria, sus palabras, su código y sus cuentas. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { escribirDireccion, escribirNumero, escribirOctetos } from '../comun/bytes.ts';
import type { Estado } from './estado.ts';
import { explicarBloque, explicarFranja, explicarFuncion, explicarPalabra } from './explicar.ts';
import { leerPalabra } from './leer.ts';
import { funcionActual, ordenPendiente, queHayEn } from './maquina.ts';
import type { Franja } from './maquina.ts';
import { contar, de, enFrase } from './nombres.ts';
import type { Bloque, Funcion, Palabra, PapelDeBloque } from './tipos.ts';

export const piezas = ({ franjas }: Estado): readonly IdPieza[] => franjas.map(({ id }) => id);

/** Los registros que usa el programa de una franja, en el orden en que salen. */
function registrosDe({ mundo }: Franja): readonly string[] {
  const nombres = mundo.funciones.flatMap(({ ordenes }) =>
    ordenes.flatMap((orden) =>
      orden.tipo === 'leer'
        ? [
            ...orden.lecturas.map(({ registro }) => registro),
            ...Object.keys(orden.valores ?? {}),
            ...Object.keys(orden.copias ?? {}),
          ]
        : [],
    ),
  );
  return [...new Set(nombres)];
}

const cifra = (nombre: string, valor: string, categoria: Cifra['categoria'], matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria,
  ...(matiz === undefined ? {} : { matiz }),
});

const enSitio = (direccion: number): Cifra =>
  cifra('Dirección', escribirDireccion(direccion), 'ilustracion', 'cambia en cada ejecución');

/** Del dato a la tabla y al código, como los recorre una llamada. */
const ORDEN_DE_BLOQUES: readonly PapelDeBloque[] = [
  'lista',
  'objeto',
  'busqueda',
  'tabla',
  'clase',
  'metodo',
  'descripcion',
  'resto',
];

function examinarFranja(estado: Estado, franja: Franja): PiezaViva {
  const { id, nombre, mundo, terminada } = franja;
  const total = mundo.visitas.length;
  return {
    id,
    padre: null,
    nombre,
    valor:
      total === 0
        ? 'Sin figuras'
        : `Llamada ${estado.llamada + 1} de ${total}, ${terminada ? 'acabada' : contar(franja.pasos, 'paso', 'pasos')}`,
    explicacion: explicarFranja(franja.modo),
    partes: [
      ...mundo.bloques
        .filter(({ padre }) => padre === id)
        .toSorted((uno, otro) => ORDEN_DE_BLOQUES.indexOf(uno.papel) - ORDEN_DE_BLOQUES.indexOf(otro.papel))
        .map((bloque) => bloque.id),
      ...mundo.funciones.map((funcion) => funcion.id),
      `${id}/procesador`,
      `${id}/suma`,
      `${id}/cuentas`,
    ],
    relaciones: [],
  };
}

/** Lo que ocupa de verdad: el trozo entero de `malloc`, si lo hay. */
function cifrasDeBloque({ mundo }: Franja, bloque: Bloque): readonly Cifra[] {
  const trozo = mundo.palabras.find(({ id }) => id === `${bloque.id}/trozo`);
  const sobra = mundo.palabras.filter(
    ({ bloque: suyo, papel }) => suyo === bloque.id && papel === 'sobrante',
  ).length;
  return [
    enSitio(bloque.direccion),
    ...(trozo === undefined || bloque.papel === 'resto'
      ? []
      : [
          cifra(
            'Con lo que añade `malloc`',
            contar(bloque.tamano + 8 + 8 * sobra, 'byte', 'bytes'),
            'implementacion',
            'glibc 2.43',
          ),
        ]),
  ];
}

function examinarBloque(franja: Franja, bloque: Bloque): PiezaViva {
  const { bloques, palabras } = franja.mundo;
  const dentro = [
    ...bloques.filter(({ padre }) => padre === bloque.id),
    ...palabras.filter((palabra) => palabra.bloque === bloque.id),
  ].toSorted((uno, otro) => uno.direccion - otro.direccion);
  return {
    id: bloque.id,
    padre: bloque.padre,
    nombre: bloque.nombre,
    valor:
      bloque.papel === 'descripcion'
        ? escribirDireccion(bloque.direccion)
        : contar(bloque.tamano, 'byte', 'bytes'),
    explicacion: explicarBloque(franja, bloque),
    cifras: cifrasDeBloque(franja, bloque),
    partes: dentro.map(({ id }) => id),
    relaciones: [],
  };
}

function examinarPalabra(franja: Franja, palabra: Palabra): PiezaViva {
  const { mundo } = franja;
  const destino = palabra.apunta;
  const donde = [...mundo.bloques, ...mundo.funciones].find(({ id }) => id === destino);
  const relaciones: readonly RelacionViva[] =
    destino === null || donde === undefined
      ? []
      : [
          {
            tipo: 'apunta',
            hacia: destino,
            explicacion: `Guarda la dirección ${de('papel' in donde && 'ordenes' in donde ? `\`${donde.nombre}\`` : donde.nombre)}.`,
          },
        ];
  return {
    id: palabra.id,
    padre: palabra.bloque,
    nombre: palabra.nombre,
    valor: leerPalabra(palabra),
    explicacion: explicarPalabra(franja, palabra),
    cifras: [
      enSitio(palabra.direccion),
      cifra('Bytes, en el orden de la memoria', escribirOctetos(palabra.octetos), 'implementacion', 'x86-64'),
      cifra('Veces leída', String(franja.veces[palabra.id] ?? 0), 'ilustracion'),
    ],
    partes: [],
    relaciones,
  };
}

function examinarFuncion(franja: Franja, funcion: Funcion): PiezaViva {
  const [primera] = funcion.ordenes;
  const sigue = primera?.tipo === 'restar' ? queHayEn(franja, primera.sigue) : null;
  const copiada =
    funcion.papel === 'bucle' && funcion.figura !== null
      ? `${franja.id}/funcion-${funcion.figura}-area`
      : null;
  return {
    id: funcion.id,
    padre: franja.id,
    nombre: `\`${funcion.nombre}\``,
    valor: escribirDireccion(funcion.direccion),
    explicacion: explicarFuncion(funcion),
    ...(funcion.papel === 'bucle'
      ? {}
      : { cifras: [cifra('Veces que se ha llamado', String(franja.veces[funcion.id] ?? 0), 'ilustracion')] }),
    partes: [],
    relaciones: [
      ...(sigue === null
        ? []
        : [
            {
              tipo: 'precede',
              hacia: sigue.id,
              explicacion: `Corrige la dirección y sigue en ${sigue.nombre}.`,
            } as const,
          ]),
      ...(copiada === null
        ? []
        : [
            {
              tipo: 'copia',
              hacia: copiada,
              explicacion: 'El compilador ha metido dentro una copia de su cuerpo.',
            } as const,
          ]),
    ],
  };
}

function examinarProcesador(franja: Franja): PiezaViva {
  const orden = ordenPendiente(franja);
  const dentro = funcionActual(franja)?.nombre;
  const instrucciones = orden?.instrucciones ?? [];
  const pendiente =
    orden === undefined
      ? 'No tiene nada pendiente en esta llamada.'
      : instrucciones.length === 0
        ? 'Ya tiene la dirección de la función: falta saltar a ella.'
        : `Lo siguiente es ${instrucciones.map((instruccion) => `\`${instruccion}\``).join(', ')}.`;
  return {
    id: `${franja.id}/procesador`,
    padre: franja.id,
    nombre: 'El procesador',
    valor: dentro === undefined ? 'Parado' : `En \`${dentro}\``,
    explicacion: pendiente,
    partes: registrosDe(franja).map((registro) => `${franja.id}/procesador/${registro}`),
    relaciones: [],
  };
}

function examinarRegistro(franja: Franja, registro: string): PiezaViva | null {
  if (!registrosDe(franja).includes(registro)) return null;
  const valor = franja.registros[registro];
  const hay = valor === undefined ? null : queHayEn(franja, valor);
  return {
    id: `${franja.id}/procesador/${registro}`,
    padre: `${franja.id}/procesador`,
    nombre: `Registro \`${registro}\``,
    valor: valor === undefined ? 'Nada de esta llamada' : escribirDireccion(valor),
    explicacion:
      registro === 'rip'
        ? 'Dice cuál es la siguiente instrucción. Escribir en él una dirección es saltar a ella.'
        : 'Guarda lo que se acaba de leer, para usarlo en el paso siguiente.',
    partes: [],
    relaciones:
      hay === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: hay.id,
              explicacion: `Ahora tiene una dirección de ${enFrase(hay.nombre)}.`,
            },
          ],
  };
}

const examinarSuma = (franja: Franja): PiezaViva => ({
  id: `${franja.id}/suma`,
  padre: franja.id,
  nombre: 'La suma',
  valor: escribirNumero(franja.suma),
  explicacion: `Las áreas de ${contar(franja.areas.length, 'figura', 'figuras')}. Va en un registro de los que guardan decimales.`,
  partes: [],
  relaciones: [],
});

function examinarCuentas(franja: Franja): PiezaViva {
  const { mundo, llamada } = franja;
  const { lecturas, cadena, saltos, bloques } = llamada;
  const enElMonton = mundo.bloques.filter(({ papel }) => papel === 'lista' || papel === 'objeto');
  const deCabecera = mundo.palabras.filter(({ papel }) => papel === 'trozo' || papel === 'sobrante').length;
  const sueltos = enElMonton.filter(({ padre }) => padre === franja.id);
  const memoria = sueltos.reduce((suma, { tamano }) => suma + tamano, 0) + 8 * deCabecera;
  const compartida = mundo.bloques.filter(
    ({ papel, padre }) =>
      padre === franja.id && (papel === 'tabla' || papel === 'clase' || papel === 'metodo'),
  );
  return {
    id: `${franja.id}/cuentas`,
    padre: franja.id,
    nombre: 'Las cuentas',
    valor: `${contar(lecturas, 'lectura', 'lecturas')} y ${contar(saltos, 'salto', 'saltos')}`,
    explicacion:
      'Lo que ha costado en esta llamada averiguar a qué función había que ir. Los campos de la figura se leen aparte.',
    cifras: [
      cifra('Lecturas que esperan a otra', String(Math.max(0, cadena - 1)), 'ilustracion'),
      cifra('Bloques de memoria tocados', String(bloques), 'ilustracion'),
      ...(mundo.bytesPorElemento === null
        ? []
        : [cifra('Bytes por elemento de la lista', String(mundo.bytesPorElemento), 'implementacion')]),
      cifra('Memoria de la lista y las figuras', contar(memoria, 'byte', 'bytes'), 'implementacion'),
      cifra(
        'Memoria de las tablas, una vez por tipo',
        contar(
          compartida.reduce((suma, { tamano }) => suma + tamano, 0),
          'byte',
          'bytes',
        ),
        'implementacion',
      ),
    ],
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [cual = '', grupo, registro] = id.split('/');
  const franja = estado.franjas.find((una) => una.id === cual);
  if (franja === undefined) return null;
  if (grupo === undefined) return examinarFranja(estado, franja);
  const { bloques, palabras, funciones } = franja.mundo;
  const bloque = bloques.find((uno) => uno.id === id);
  if (bloque !== undefined) return examinarBloque(franja, bloque);
  const palabra = palabras.find((una) => una.id === id);
  if (palabra !== undefined) return examinarPalabra(franja, palabra);
  const funcion = funciones.find((una) => una.id === id);
  if (funcion !== undefined) return examinarFuncion(franja, funcion);
  if (id === `${cual}/procesador`) return examinarProcesador(franja);
  if (grupo === 'procesador' && registro !== undefined && id === `${cual}/procesador/${registro}`) {
    return examinarRegistro(franja, registro);
  }
  if (id === `${cual}/suma`) return examinarSuma(franja);
  return id === `${cual}/cuentas` ? examinarCuentas(franja) : null;
}

export const nombreDePieza = (estado: Estado, id: IdPieza): string | null =>
  examinar(estado, id)?.nombre ?? null;
