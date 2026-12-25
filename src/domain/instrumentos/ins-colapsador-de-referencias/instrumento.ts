import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { escribirParametro, motor } from './motor.ts';
import { noCompila, vacia, viajeDe } from './viaje.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

/** Cuál de las opciones «en las dos», «solo en la primera», «solo en la segunda» y «en ninguna» es verdad. */
const enCual = (
  finales: readonly [Final<Estado>, Final<Estado>],
  pasa: (estado: Estado) => boolean,
): number => {
  const [una, otra] = finales.map(({ estado }) => pasa(estado));
  return una === true ? (otra === true ? 0 : 1) : otra === true ? 2 : 3;
};

const seMueve = (estado: Estado): boolean => viajeDe(estado).facturar === 'mueve';
/** «Se copia», «se mueve» o, si no compila, «queda fuera». */
const loQueHaceCon = ({ estado }: Final<Estado>): string => viajeDe(estado).facturar ?? 'queda fuera';
const comoAcaba = ({ estado }: Final<Estado>): string => (vacia(estado) ? 'vacía' : 'llena');

export const mesaDelColapsador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-colapsador-de-referencias',
    titulo: 'El colapsador de referencias',
    resumen:
      'Una maleta que pasa por `mostrador` antes de llegar a `facturar`. En cada paso se ve qué vale `T`, qué queda del parámetro y si al final la copian o la vacían.',
    representa: [
      'Qué se deduce de `T` con cinco parámetros distintos, y cuándo lleva un `&`.',
      'En qué se quedan dos referencias seguidas, en el parámetro y en `std::forward`.',
      'A qué se liga cada parámetro, y qué hace `facturar` con lo que recibe.',
    ],
    omite: [
      'Los `volatile`, los arrays y las funciones, que se deducen con reglas propias.',
      'Cómo se elige entre varias funciones que se llamen igual. Aquí solo hay una `mostrador`.',
      'Lo que queda en una maleta vaciada, que lo decide quien ha escrito la clase.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§13.10.3.2, párrs. 2 y 3' },
      { recurso: NORMA, lugar: '§9.3.4.3, párr. 6' },
      { recurso: '07-spec-2026-eel-forward', lugar: 'párr. 3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-variable-y-un-temporal',
      titulo: 'Una variable y un temporal',
      invitacion:
        'La plantilla es la misma en las dos, `mostrador(T&& maleta)`. Cada `&` es un ladrillo. Mira cuántos trae `T`, cuántos pone el parámetro y cuántos quedan.',
      configuracion: { argumento: 'azul', parametro: 'T&&', entrega: null },
      comparar: {
        rotulos: ['Una variable', 'Un temporal'],
        configuracion: { argumento: 'temporal', parametro: 'T&&', entrega: null },
      },
      horizonte: 5,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿De qué tipo es el parámetro en cada una?',
        opciones: [
          '`Maleta&&` en las dos',
          '`Maleta&` en las dos',
          '`Maleta&` con la variable y `Maleta&&` con el temporal',
          'La variable no entra',
        ],
        correcta: ([variable, temporal]) => {
          if (noCompila(variable.estado) !== null) return 3;
          const [una, otra] = [variable, temporal].map(({ estado }) => escribirParametro(estado));
          return una === 'Maleta&&' ? 0 : otra === 'Maleta&' ? 1 : 2;
        },
        explicacion: ([variable, temporal]) =>
          `Con la variable, \`T\` es \`Maleta&\` y el parámetro sería \`Maleta& &&\`, que se queda en \`${escribirParametro(variable.estado)}\`. Con el temporal, \`T\` es \`Maleta\`, no hay nada que juntar y queda \`${escribirParametro(temporal.estado)}\`.`,
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'entregarla-por-su-nombre',
      titulo: 'Entregarla por su nombre',
      invitacion:
        'La maleta es un temporal, y en las dos entra igual. Dentro de `mostrador` tiene nombre, y eso cambia lo que recibe `facturar`.',
      configuracion: { argumento: 'temporal', parametro: 'T&&', entrega: 'nombre' },
      comparar: {
        rotulos: ['Por su nombre', 'Con `std::forward`'],
        configuracion: { argumento: 'temporal', parametro: 'T&&', entrega: 'forward' },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál se mueve la maleta?',
        opciones: ['En las dos', 'Solo por su nombre', 'Solo con `std::forward`', 'En ninguna'],
        correcta: (finales) => enCual(finales, seMueve),
        explicacion: ([nombre, forward]) =>
          `Por su nombre se ${loQueHaceCon(nombre)}, porque un nombre es un lvalue aunque su tipo lleve \`&&\`. \`std::forward<T>\` convierte a \`T&&\`, que con esta \`T\` es un rvalue, y así se ${loQueHaceCon(forward)}.`,
      },
      fotogramas: [0, 2, 4, 5, 6],
    },
    {
      id: 'la-maleta-de-otro',
      titulo: 'La maleta de otro',
      invitacion:
        'Quien llama pasa `azul` sin `std::move`, así que cuenta con seguir teniéndola. Cambia solo cómo la entrega `mostrador`.',
      configuracion: { argumento: 'azul', parametro: 'T&&', entrega: 'forward' },
      comparar: {
        rotulos: ['Con `std::forward`', 'Con `std::move`'],
        configuracion: { argumento: 'azul', parametro: 'T&&', entrega: 'move' },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál se queda vacía `azul`?',
        opciones: ['En las dos', 'Solo con `std::forward`', 'Solo con `std::move`', 'En ninguna'],
        correcta: (finales) => enCual(finales, vacia),
        explicacion: ([forward, move]) =>
          `\`std::forward\` mira \`T\`, ve el \`&\` y entrega un lvalue, así que \`azul\` acaba ${comoAcaba(forward)}. \`std::move\` no mira nada, da un permiso que quien llamó no había dado y la deja ${comoAcaba(move)}. Desde fuera, las dos llamadas se escriben igual.`,
      },
      fotogramas: [0, 2, 4, 6, 8],
    },
    {
      id: 'quien-acepta-un-temporal',
      titulo: 'Quién acepta un temporal',
      invitacion:
        'Antes de C++11 había dos maneras de recibir una maleta sin copiarla. Aquí se les da a las dos una que no tiene nombre.',
      configuracion: { argumento: 'temporal', parametro: 'T&', entrega: 'nombre' },
      comparar: {
        rotulos: ['Con `T&`', 'Con `T const&`'],
        configuracion: { argumento: 'temporal', parametro: 'T const&', entrega: 'nombre' },
      },
      horizonte: 6,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál entra el temporal?',
        opciones: ['En las dos', 'Solo con `T&`', 'Solo con `T const&`', 'En ninguna'],
        correcta: (finales) => enCual(finales, (estado) => viajeDe(estado).entra),
        explicacion: ([, constante]) =>
          `Con \`T&\`, la función podría cambiar una maleta que nadie va a volver a mirar, y no se permite. \`T const&\` promete no tocarla y acepta lo que sea. Pero entonces ya no se puede vaciar, y la maleta se ${loQueHaceCon(constante)} aunque no la quisiera nadie.`,
      },
      fotogramas: [0, 2, 3, 4],
    },
    {
      id: 'elige-tu',
      titulo: 'Elige tú',
      invitacion:
        'Cambia lo que se pasa, cómo está escrito el parámetro y cómo se entrega. Hay sesenta combinaciones. Busca una que no compile y otra en la que se vacíe una maleta que hacía falta.',
      configuracion: { argumento: 'fija', parametro: 'T&&', entrega: 'forward' },
      horizonte: 8,
      fotogramas: [0, 2, 4, 6, 8],
    },
  ],
};

export default registrar(mesaDelColapsador);
