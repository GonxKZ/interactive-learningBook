/** Lo que se lee en cada línea y en cada casilla. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Lenguaje, Linea, Suceso, Tipo } from './estado.ts';
import { nombreDe } from './memoria.ts';
import { CANDADOS, compila, escribir, veredicto } from './reglas.ts';
import type { Veredicto } from './reglas.ts';

export const LENGUAJE: Readonly<Record<Lenguaje, string>> = { cpp: 'C++', c: 'C' };

export const idDeCasilla = (de: Tipo, a: Tipo): IdPieza => `tabla/${de}-${a}`;
export const idDeLinea = (cual: Linea): IdPieza => `programa/${cual}`;

/** Cada línea, tal como está escrita con esos tipos. */
export function codigoDe(cual: Linea, a: Tipo): string {
  switch (cual) {
    case 'convertir':
      return `${escribir(a)} q = &p;`;
    case 'escribir-por-q':
      return "**q = 'X';";
    case 'mover-p':
      return `*q = &${nombreDe('otra', a)};`;
    case 'escribir-por-p':
      return "*p = 'X';";
  }
}

/** En una casilla, qué pasa. */
export const RESULTADO: Readonly<Record<Veredicto, string>> = {
  si: 'compila',
  'pierde-la-letra': 'no compila, pierde un `const`',
  'pierde-el-medio': 'no compila, pierde un `const`',
  'deja-un-hueco': 'no compila, deja un hueco',
  'no-en-c': 'no compila en C',
};

export const POR_QUE: Readonly<Record<Veredicto, string>> = {
  si: 'Por el puntero nuevo se puede hacer lo mismo que por el de antes, o menos.',
  'pierde-la-letra': 'Por el puntero nuevo se podría escribir en una letra que era constante.',
  'pierde-el-medio': 'Por el puntero nuevo se podría cambiar un puntero que era constante.',
  'deja-un-hueco':
    'Solo se añade un `const`, y parece inofensivo. Pero por el puntero nuevo se puede guardar la dirección de una letra constante donde el de antes puede escribir.',
  'no-en-c':
    'No hay ningún peligro, y en C++ compila. C solo deja añadir el `const` del puntero de en medio.',
};

const convertir = (de: Tipo, a: Tipo, lenguaje: Lenguaje): string => {
  const cual = veredicto(de, a, lenguaje);
  if (cual === 'no-en-c') return 'En C no compila, y en C++ sí. Aquí se obliga con un molde, para seguir.';
  if (!compila(cual)) return 'No compila. Aquí se obliga con un molde, para ver qué evitaba.';
  return de === a
    ? '`q` es del mismo tipo que `&p`. Compila.'
    : `\`&p\` es un \`${escribir(de)}\`, y se convierte en un \`${escribir(a)}\`. Compila.`;
};

function loQueHace({ cual, de, a, lenguaje, cambia, rota }: Extract<Suceso, { tipo: 'ejecutada' }>): string {
  const nombre = cambia === null ? '' : `\`${nombreDe(cambia, a)}\``;
  const fin = rota
    ? ` Lo que ha cambiado es ${nombre}, que era constante.`
    : ` Cambia ${nombre}, que no era constante.`;
  switch (cual) {
    case 'convertir':
      return convertir(de, a, lenguaje);
    case 'escribir-por-q':
      return `Según \`q\`, al final hay una letra que se puede cambiar.${fin}`;
    case 'escribir-por-p':
      return `\`p\` es un \`char*\`, así que se puede escribir por él.${fin}`;
    case 'mover-p': {
      const adonde = `\`${nombreDe('otra', a)}\``;
      if (rota)
        return `Según \`q\`, \`p\` se puede cambiar, y ahora lleva a ${adonde}. ${nombre} era constante.`;
      return CANDADOS[a].letra && !CANDADOS[de].letra
        ? `\`q\` cree que \`p\` es un \`char const*\`, y guarda en él la dirección de ${adonde}. Compila.`
        : `Por \`*q\` se cambia \`p\`, que ahora lleva a ${adonde}. Compila.`;
    }
  }
}

const NO_SE_ADMITE: Readonly<Record<Linea, string>> = {
  convertir: '',
  'escribir-por-q': 'No compila. Según `q`, la letra es constante.',
  'mover-p': 'No compila. Según `q`, `p` es constante y no se le puede dar otra dirección.',
  'escribir-por-p': 'No compila. Según `p`, la letra es constante.',
};

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'ejecutada':
      return {
        texto: loQueHace(suceso),
        categoria: 'norma',
        piezas: [
          idDeLinea(suceso.cual),
          'programa',
          ...(suceso.cual === 'convertir' ? ['q'] : []),
          ...(suceso.cambia === null ? [] : [suceso.cambia]),
        ],
      };
    case 'no-compila':
      return { texto: NO_SE_ADMITE[suceso.cual], categoria: 'norma', piezas: [idDeLinea(suceso.cual)] };
    case 'falta-q':
      return { texto: 'Primero hay que hacer `q`.', piezas: ['q'] };
    case 'ya-hecha':
      return { texto: 'Esa línea ya se ha ejecutado.', piezas: [idDeLinea(suceso.cual)] };
    case 'acabada':
      return { texto: 'Ya se ha cambiado una constante. Vuelve atrás y prueba otra línea.' };
  }
}
