import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const LISTA = [5, 3, 1, 4, 2];
const BUCLE: Configuracion = { programa: 'bucle', tubos: 1, lista: LISTA };
const SEGUIDO: Configuracion = { programa: 'seguido', tubos: 1, lista: LISTA };

const opcionDe = (opciones: readonly string[], { estado }: Final<Estado>): number =>
  opciones.indexOf(String(estado.turnos));

const PARA_EL_BUCLE = ['10', '31', '43', '74'] as const;
const PARA_EL_SEGUIDO = ['6', '13', '37', '74'] as const;
const PARA_DOS_TUBOS = ['7', '10', '13'] as const;

export const mesaDelCuelloDeBotella: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cuello-de-botella',
    titulo: 'El tubo por el que pasa todo',
    resumen: 'Cuenta las palabras que cruzan entre el procesador y la memoria, y para qué sirve cada una.',
    representa: [
      'Cada palabra que va o viene de la memoria mientras la CPU mínima suma una lista.',
      'Cuáles son órdenes, cuáles son números de la cuenta y cuáles solo sirven para saber dónde mirar.',
      'Qué se gana con una memoria aparte para las órdenes, y qué se pierde.',
    ],
    omite: [
      'El tiempo que pasa el procesador haciendo cuentas. Aquí solo se cuentan los turnos del tubo.',
      'Las cachés, que en un procesador de verdad evitan la mayor parte de estos viajes.',
      'Que por un tubo de verdad pueden viajar varias palabras seguidas a la vez.',
    ],
    fuentes: [{ recurso: '05-1978-backus-liberated-from-von-neumann-style', lugar: '§3, p. 615–616' }],
  },
  motor,
  escenarios: [
    {
      id: 'el-bucle',
      titulo: 'Lo que cuesta sumar cinco números',
      invitacion:
        'Es el programa que reescribe su primera orden. Fíjate en para qué sirve cada palabra que cruza.',
      configuracion: BUCLE,
      horizonte: 100,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas palabras cruzan el tubo para sumar estos cinco números?',
        opciones: PARA_EL_BUCLE,
        correcta: ([final]) => opcionDe(PARA_EL_BUCLE, final),
        explicacion: ([{ estado }]) =>
          `Cruzan ${estado.turnos}. ${estado.cuenta.ordenes} son órdenes, ${estado.cuenta.direcciones} solo sirven para averiguar qué celda toca después y ${estado.cuenta.datos} tienen que ver con la suma.`,
      },
      fotogramas: [0, 2, 14, 74],
    },
    {
      id: 'sin-bucle',
      titulo: 'La misma suma sin dar vueltas',
      invitacion: 'Este programa nombra las cinco celdas una por una, y se compara con el bucle de antes.',
      configuracion: SEGUIDO,
      comparar: { rotulos: ['Orden a orden', 'Con el bucle'], configuracion: BUCLE },
      horizonte: 100,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas palabras cruzan si el programa nombra las cinco celdas una por una?',
        opciones: PARA_EL_SEGUIDO,
        correcta: ([seguido]) => opcionDe(PARA_EL_SEGUIDO, seguido),
        explicacion: ([seguido, bucle]) =>
          `Cruzan ${seguido.estado.turnos} en lugar de ${bucle.estado.turnos}. Las direcciones van dentro de las órdenes y la suma se queda en el acumulador hasta el final. A cambio, este programa solo sabe sumar cinco números.`,
      },
      fotogramas: [0, 7, 13],
    },
    {
      id: 'dos-tubos',
      titulo: 'Un tubo para las órdenes y otro para los datos',
      invitacion: 'Las órdenes están ahora en su propia memoria. Mira qué viaja mientras llega cada dato.',
      configuracion: { ...SEGUIDO, tubos: 2 },
      comparar: { rotulos: ['Dos tubos', 'Un tubo'], configuracion: SEGUIDO },
      horizonte: 40,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuántos turnos acaba con dos tubos lo que con uno necesita 13?',
        opciones: PARA_DOS_TUBOS,
        correcta: ([dos]) => opcionDe(PARA_DOS_TUBOS, dos),
        explicacion: ([dos, uno]) =>
          `Acaba en ${dos.estado.turnos} en vez de en ${uno.estado.turnos}. Cruzan las mismas palabras, pero mientras viaja el dato de una orden viaja ya la orden siguiente.`,
      },
      fotogramas: [0, 2, 7],
    },
    {
      id: 'bucle-partido',
      titulo: 'El bucle, con las órdenes en otra memoria',
      invitacion:
        'Este programa necesita cambiar su primera orden, y ahora la orden y los datos están separados.',
      configuracion: { ...BUCLE, tubos: 2 },
      horizonte: 200,
      prediccion: {
        segun: 'esta-historia',
        hastaElHorizonte: true,
        pregunta: '¿Qué hace el bucle si no puede tocar la memoria de las órdenes?',
        opciones: [
          'Acaba igual de bien, en la mitad de turnos',
          'Suma una y otra vez el primer número y no se para',
          'Se para en cuanto intenta escribir la orden',
        ],
        correcta: ([{ estado, terminada }]) => {
          if (!terminada) return 1;
          return estado.maquina.memoria[9] === 15 ? 0 : 2;
        },
        explicacion: ([{ estado }]) =>
          `Después de ${estado.turnos} turnos sigue dando vueltas. El 27 que tendría que ser la orden LOAD 11 se guarda en la celda 0 de la memoria de datos, que ya no lee nadie, y la orden de verdad sigue siendo LOAD 10. En cada vuelta suma otro ${estado.configuracion.lista[0] ?? 0}.`,
      },
      fotogramas: [0, 9, 18],
    },
  ],
};

export default registrar(mesaDelCuelloDeBotella);
