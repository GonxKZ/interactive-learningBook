import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { nodoEn } from './clave.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { FUERA, OFICIOS } from './oficios.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const sale = ({ estado }: Final<Estado>, oficio: string): boolean => nodoEn(estado) === oficio;
const loQueHace = ({ estado }: Final<Estado>): string => {
  const nodo = nodoEn(estado);
  return typeof nodo === 'string' && nodo !== FUERA ? OFICIOS[nodo].hace.toLowerCase() : '';
};

/** Cuál de los cuatro es verdad: el primero, el segundo, los dos o ninguno. */
function enCual(uno: boolean, otro: boolean): number {
  if (uno) return otro ? 2 : 0;
  return otro ? 1 : 3;
}

export const mesaDelAtlas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-buscador-del-atlas',
    titulo: 'La clave del atlas',
    resumen:
      'Una clave como las de las plantas, para los símbolos de C++. Tienes uno delante, contestas a lo que pregunta mirando lo que hay a los lados, y van quedando menos oficios hasta que sale el suyo.',
    representa: [
      'Los oficios de los once símbolos del capítulo y unos cuantos más, con una línea que compila en cada uno.',
      'Que casi siempre basta con mirar lo que hay justo a la izquierda.',
      'El nodo con el que Clang guarda cada línea en su árbol.',
    ],
    omite: [
      'Los símbolos con un solo oficio, como `;` o `%`.',
      'Los nombres que dependen de una plantilla, que no se sabe qué son hasta que se rellena.',
      'Las formas menos corrientes. Si ninguna cuadra, la clave dice que ese no está.',
    ],
    fuentes: [{ recurso: NORMA, lugar: '§7.5 a §9.12 y §13' }],
  },
  motor,
  escenarios: [
    {
      id: 'dos-en-la-misma-linea',
      titulo: 'Dos asteriscos seguidos',
      invitacion:
        'La línea es la misma, y en cada historia se mira uno de los dos asteriscos. Contesta a las preguntas con lo que ese tiene a los lados.',
      configuracion: { simbolo: 'asterisco', problema: 'primer-asterisco' },
      comparar: {
        rotulos: ['El primero', 'El segundo'],
        configuracion: { simbolo: 'asterisco', problema: 'segundo-asterisco' },
      },
      horizonte: 2,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de los dos va adonde señala `p`?',
        opciones: ['El primero', 'El segundo', 'Los dos', 'Ninguno'],
        correcta: ([primero, segundo]) =>
          enCual(sale(primero, 'asterisco_indireccion'), sale(segundo, 'asterisco_indireccion')),
        explicacion: ([primero, segundo]) =>
          `El primero tiene un valor a la izquierda, y ${loQueHace(primero)}. El segundo no tiene un valor, porque lo que hay es otro operador, y ${loQueHace(segundo)}.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'crear-o-declarar',
      titulo: 'Con algo dentro y sin nada',
      invitacion:
        'Las dos líneas empiezan igual, y en una los paréntesis están vacíos. Pregúntale a la clave qué hacen en cada una.',
      configuracion: { simbolo: 'parentesis', problema: 'vacia' },
      comparar: {
        rotulos: ['Sin nada dentro', 'Con valores'],
        configuracion: { simbolo: 'parentesis', problema: 'tres' },
      },
      horizonte: 2,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de las dos se crea un `string`?',
        opciones: ['En `vacia`', 'En `tres`', 'En las dos', 'En ninguna'],
        correcta: ([vacia, tres]) =>
          enCual(sale(vacia, 'parentesis_inicializar'), sale(tres, 'parentesis_inicializar')),
        explicacion: ([vacia, tres]) =>
          `Con los paréntesis vacíos, la línea ${loQueHace(vacia)}. Se llama \`vacia\`, no recibe nada y devuelve un \`string\`. Con valores dentro no puede ser una función, y la línea ${loQueHace(tres)}.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'tu-simbolo',
      titulo: 'El que tengas delante',
      invitacion:
        'Elige un símbolo y busca en tus programas una línea que lo tenga. Contesta mirándola. Después prueba con otra en la que haga otra cosa.',
      configuracion: { simbolo: 'parentesis', problema: null },
      horizonte: 2,
      fotogramas: [0, 1],
    },
  ],
};

export default registrar(mesaDelAtlas);
