import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { conversionesDe, cuerposDe, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const cardelli = {
  recurso: '05-1985-cardelli-wegner-on-understanding-types-polymorphism',
  lugar: '§1.3, pp. 4 y 5',
};

const CUANTOS = [
  'Uno a cada lado',
  'Uno para `+` y tres para `ultimo`',
  'Tres para `+` y uno para `ultimo`',
  'Tres a cada lado',
] as const;
const TOCAR = ['En ninguna', 'Solo en `mitad`', 'Solo en `describe`', 'En las dos'] as const;

export const mesaDelPolimorfismo: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-polimorfismo-segun-strachey',
    titulo: 'El mismo nombre con varios tipos',
    resumen:
      'Se llama a una operación con enteros, reales, textos y figuras, y se mira qué trozo de programa se ejecuta cada vez y qué se le hace antes al dato. Con eso se decide de qué clase es.',
    representa: [
      'Que un nombre puede valer para varios tipos por motivos distintos, y que se distinguen por lo que se ejecuta.',
      'Que lo paramétrico vale para cualquier cosa, y lo ad hoc para una lista.',
      'Que una clase de tipos junta las dos ideas. El trozo es uno y la operación de dentro cambia.',
    ],
    omite: [
      'Se cuentan los trozos que alguien ha escrito. C++ y Rust hacen después una copia compilada de `ultimo` y de `cuadrado` para cada tipo.',
      'En C++ una suma puede convertir además uno de sus lados. Aquí los dos son del mismo tipo.',
      'Las plantillas de C++ pueden tener una versión especial para un tipo, y entonces no hacen lo mismo con todos.',
    ],
    fuentes: [
      { recurso: '05-1967-strachey-fundamental-concepts-in-programming-languages', lugar: '§3.6.4, p. 37' },
      cardelli,
      { recurso: '05-1989-wadler-blott-how-to-make-adhoc-polymorphism-less-adhoc', lugar: '§3, pp. 3 y 4' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'un-mas-y-un-ultimo',
      titulo: '`+` y `ultimo`',
      invitacion:
        'A la izquierda, el `+` de C++. A la derecha, una plantilla que da el último de un vector. A las dos se les da un entero, un real, un texto y un círculo, o un vector de ellos.',
      configuracion: { operacion: 'suma', guion: ['entero', 'real', 'texto', 'circulo'] },
      comparar: {
        rotulos: ['El signo `+`', 'La plantilla `ultimo`'],
        configuracion: { operacion: 'ultimo', guion: ['entero', 'real', 'texto', 'circulo'] },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos trozos de programa distintos ha tenido que escribir alguien?',
        opciones: CUANTOS,
        correcta: ([suma, ultimo]) =>
          (cuerposDe(suma.estado).length > 1 ? 2 : 0) + (cuerposDe(ultimo.estado).length > 1 ? 1 : 0),
        explicacion: ([suma, ultimo]) =>
          `Con \`+\` se han ejecutado ${cuerposDe(suma.estado).length}, y con el círculo no compila, porque su suma no la ha escrito nadie. Con \`ultimo\`, ${cuerposDe(ultimo.estado).length === 1 ? 'uno' : cuerposDe(ultimo.estado).length}, que también vale para círculos sin que su autor pensara en ellos.`,
      },
      fotogramas: [0, 2, 4, 5],
    },
    {
      id: 'convertir-o-heredar',
      titulo: 'Convertir el dato o aceptarlo como es',
      invitacion:
        'Aquí las dos funciones se han escrito una vez. `mitad` pide un real y `describe` pide una figura. Mira qué llega dentro en cada llamada.',
      configuracion: { operacion: 'mitad', guion: ['entero', 'real', 'circulo', 'cuadrado'] },
      comparar: {
        rotulos: ['`mitad`, que pide un real', '`describe`, que pide una figura'],
        configuracion: { operacion: 'describe', guion: ['entero', 'real', 'circulo', 'cuadrado'] },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál se le hace algo al dato antes de dárselo a la función?',
        opciones: TOCAR,
        correcta: ([mitad, describe]) =>
          (conversionesDe(mitad.estado) > 0 ? 1 : 0) + (conversionesDe(describe.estado) > 0 ? 2 : 0),
        explicacion: ([mitad, describe]) =>
          `En \`mitad\`, ${conversionesDe(mitad.estado) === 1 ? 'una vez' : `${conversionesDe(mitad.estado)} veces`}, y en \`describe\`, ${conversionesDe(describe.estado) === 0 ? 'ninguna' : conversionesDe(describe.estado)}. El 3 deja de ser un entero antes de entrar en \`mitad\`. Un círculo ya es una figura.`,
      },
      fotogramas: [0, 1, 3, 5],
    },
    {
      id: 'con-diccionario',
      titulo: 'Una función y dos multiplicaciones',
      invitacion:
        'Es el `cuadrado` de Rust que aparece más abajo en el capítulo. Compáralo con `+` cambiando de operación.',
      configuracion: { operacion: 'al-cuadrado', guion: ['entero', 'real', 'texto'] },
      horizonte: 10,
      fotogramas: [0, 1, 2, 4],
    },
  ],
};

export default registrar(mesaDelPolimorfismo);
