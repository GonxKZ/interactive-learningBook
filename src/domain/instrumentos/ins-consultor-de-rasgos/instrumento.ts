import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { RASGOS } from './estado.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { respuesta } from './textos.ts';
import { contesta } from './tipos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';
const CUANTAS = [1, 2, 4, 6] as const;

/** A cuántas de las ocho contestan distinto. */
const distintas = (uno: Estado, otro: Estado): number =>
  RASGOS.filter((rasgo) => contesta(rasgo, uno) !== contesta(rasgo, otro)).length;

export const mesaDeRasgos: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-consultor-de-rasgos',
    titulo: 'Preguntarle a un tipo',
    resumen:
      'Un tipo abierto por capas, de fuera adentro, y ocho preguntas de `<type_traits>`. Con cada una se ve en qué capa se fija y qué contesta. Después se le puede ir quitando lo de fuera, y ver qué respuestas cambian.',
    representa: [
      'En qué capa del tipo se fija cada pregunta, y que no mira más adentro.',
      'Que casi todas se saltan un `const` que esté por fuera.',
      'Qué quitan `remove_reference_t`, `remove_const_t` y `remove_pointer_t`.',
    ],
    omite: [
      '`volatile`, que se porta igual que `const`.',
      'Las funciones, los arrays y los punteros a miembro, que tienen sus propias preguntas.',
      'Las demás preguntas de `<type_traits>`.',
    ],
    fuentes: [{ recurso: NORMA, lugar: '§21.3.5 y §21.3.8' }],
  },
  motor,
  escenarios: [
    {
      id: 'con-una-referencia',
      titulo: 'Una referencia por fuera',
      invitacion:
        'Al segundo solo le falta la referencia. Haz las ocho preguntas a los dos y mira en qué capa se fija cada una.',
      configuracion: { base: 'int', capas: ['referencia', 'const'], seQuita: false },
      comparar: {
        rotulos: ['`int const&`', '`int const`'],
        configuracion: { base: 'int', capas: ['const'], seQuita: false },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿A cuántas de las ocho contestan distinto?',
        opciones: ['A una', 'A dos', 'A cuatro', 'A seis'],
        correcta: ([con, sin]) =>
          CUANTAS.findIndex((cuantas) => cuantas === distintas(con.estado, sin.estado)),
        explicacion: ([con, sin]) =>
          `A ${distintas(con.estado, sin.estado)}. Con la referencia por fuera, todas hablan de ella. Si es \`const\` contesta que ${respuesta('is_const', con.estado)}, y si es un entero, que ${respuesta('is_integral', con.estado)}. Para preguntar por el \`int\` hay que quitarla antes.`,
      },
      fotogramas: [0, 1, 2, 4, 6, 8],
    },
    {
      id: 'donde-esta-el-const',
      titulo: 'De quién es el `const`',
      invitacion:
        'En los dos hay un puntero, un `const` y un `int`, y están en otro orden. Empieza por la primera pregunta y mira en qué se fija.',
      configuracion: { base: 'int', capas: ['puntero', 'const'], seQuita: false },
      comparar: {
        rotulos: ['`int const*`', '`int* const`'],
        configuracion: { base: 'int', capas: ['const', 'puntero'], seQuita: false },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿De cuál contesta `is_const_v` que es `const`?',
        opciones: ['De los dos', 'De `int const*`', 'De `int* const`', 'De ninguno'],
        correcta: (finales) => {
          const [aConst, elConst] = finales.map(({ estado }) => contesta('is_const', estado));
          if (aConst === true) return elConst === true ? 0 : 1;
          return elConst === true ? 2 : 3;
        },
        explicacion: ([aConst, elConst]) =>
          `Del primero dice que ${respuesta('is_const', aConst.estado)}, porque el puntero se puede cambiar y lo constante es el \`int\` al que apunta. Del segundo dice que ${respuesta('is_const', elConst.estado)}, porque el \`const\` está por fuera.`,
      },
      fotogramas: [0, 1, 2, 3, 5, 8],
    },
    {
      id: 'quitar-capas',
      titulo: 'Quitar lo de fuera',
      invitacion:
        'Pregunta, quita una capa y mira qué respuestas cambian. Busca también uno del que `is_copy_constructible_v` diga que sí y que al copiarlo no compilaría.',
      configuracion: { base: 'string', capas: ['referencia', 'const'], seQuita: true },
      horizonte: 10,
      fotogramas: [0, 4, 8, 9, 10],
    },
  ],
};

export default registrar(mesaDeRasgos);
