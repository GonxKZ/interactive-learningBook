import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { ANCHO, LATENCIA, motor, terminado } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import {
  desdeCero,
  encadenado,
  productos,
  VALORES_DE_LOS_BUCLES,
  VALORES_DE_LOS_PRODUCTOS,
} from './programas.ts';

const deProductos = (cuantos: number, fisicos: number): Configuracion => ({
  programa: productos(cuantos),
  valores: VALORES_DE_LOS_PRODUCTOS,
  fisicos,
  renombra: true,
  leeAntes: true,
});

const deBucle = (programa: Configuracion['programa'], fisicos: number): Configuracion => ({
  programa,
  valores: VALORES_DE_LOS_BUCLES,
  fisicos,
  renombra: true,
  leeAntes: true,
});

export const mesaDelRenombrador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-renombrador',
    titulo: 'Un nombre, muchos registros',
    resumen:
      'Un programa corto pasa por la tabla de renombrado, y se ve qué registro recibe cada instrucción y cuándo puede empezar.',
    representa: [
      'Los tres pasos del renombrado: buscar lo que se lee, coger un registro libre y apuntarlo en la tabla.',
      'Que una instrucción empieza cuando tiene sus datos, y que sin renombrar tiene que esperar también por el nombre.',
      'Que un registro físico se suelta cuando se retira la instrucción que lo sustituyó.',
    ],
    omite: [
      `Las cantidades de un núcleo de verdad. Aquí entran ${ANCHO} instrucciones por ciclo y hay un puñado de registros; en Zen 4 entran seis y hay 224.`,
      `Todas las unidades menos el multiplicador, que se dan por sobradas. La carga tarda siempre ${LATENCIA.carga} ciclos, como si el dato estuviera en la caché más cercana.`,
      'Los fallos y los saltos. Aquí ninguna instrucción se deshace.',
      'El renombrado de las banderas.',
    ],
    fuentes: [
      { recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diaps. 6 y 22' },
      { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.10.2 y §2.10.3, págs. 33 y 34' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-productos',
      titulo: 'Dos productos que solo comparten un nombre',
      invitacion:
        'Sigue la fila de `rax` en la tabla y fíjate en cuándo empieza la instrucción 4 en cada historia.',
      configuracion: deProductos(2, 12),
      comparar: {
        rotulos: ['Con renombrado', 'Sin renombrado'],
        configuracion: { ...deProductos(2, 12), renombra: false },
      },
      horizonte: 60,
      fotogramas: [0, 2, 8],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos ciclos ahorra renombrar en estas seis instrucciones?',
        opciones: ['Ninguno', 'Entre uno y tres', 'Más de tres'],
        correcta: ([con, sin]) => {
          const ahorro = sin.estado.ciclo - con.estado.ciclo;
          if (ahorro === 0) return 0;
          return ahorro > 3 ? 2 : 1;
        },
        explicacion: ([con, sin]) =>
          `Con renombrado acaba en el ciclo ${con.estado.ciclo}, y sin él, en el ${sin.estado.ciclo}. Sin renombrar, la segunda carga no puede escribir en \`rax\` hasta que se ha guardado el primer producto, y los dos productos van uno detrás de otro.`,
      },
    },
    {
      id: 'la-tabla-antes-de-leer',
      titulo: 'Apuntar el destino antes de leer',
      invitacion:
        'En esta máquina se cambia la tabla antes de buscar los operandos. Mira qué registro lee la instrucción 2.',
      configuracion: { ...deProductos(1, 8), leeAntes: false },
      comparar: { rotulos: ['Apunta y luego lee', 'Lee y luego apunta'], configuracion: deProductos(1, 8) },
      horizonte: 40,
      fotogramas: [0, 2, 5],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué hace esta máquina con el programa?',
        opciones: ['Lo termina y guarda el producto', 'Lo termina, pero guarda otro número', 'No lo termina'],
        correcta: ([{ estado }]) => {
          if (!terminado(estado)) return 2;
          return estado.guardado[0] === 10 ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `En el ciclo ${estado.ciclo} ya no se mueve nada. La multiplicación encontró en la tabla el registro que le acababan de dar para el resultado, y espera un valor que tiene que calcular ella misma.`,
      },
    },
    {
      id: 'dos-bucles',
      titulo: 'Los dos bucles, renombrados',
      invitacion: 'Las dos historias renombran. Cuenta cuántas multiplicaciones hay en marcha a la vez.',
      configuracion: deBucle(desdeCero(6), 16),
      comparar: {
        rotulos: ['Con `mov` delante', 'Encadenado'],
        configuracion: deBucle(encadenado(6), 16),
      },
      horizonte: 80,
      fotogramas: [0, 6, 14],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas multiplicaciones llega a haber en marcha a la vez en el bucle encadenado?',
        opciones: ['Una', 'Dos', 'Tres', 'Más de tres'],
        correcta: ([, cadena]) => Math.min(cadena.estado.maximo, 4) - 1,
        explicacion: ([suelto, cadena]) =>
          `Llega a haber ${cadena.estado.maximo}, y en el del \`mov\`, ${suelto.estado.maximo}. Las dos máquinas tienen los mismos registros. En la cadena, cada multiplicación lee el que está escribiendo la anterior.`,
      },
    },
    {
      id: 'pocos-registros',
      titulo: 'Cuando se vacía la lista de libres',
      invitacion:
        'Hay ocho registros físicos para cuatro nombres. Vigila la lista de libres y mira quién se queda en la puerta.',
      configuracion: deProductos(4, 8),
      comparar: { rotulos: ['Ocho registros', 'Dieciséis'], configuracion: deProductos(4, 16) },
      horizonte: 90,
      fotogramas: [0, 9, 14],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto cuesta tener ocho registros y no dieciséis?',
        opciones: [
          'Nada, porque el programa solo usa cuatro nombres',
          'Uno o dos ciclos',
          'Más de dos ciclos',
        ],
        correcta: ([ocho, dieciseis]) => {
          const demora = ocho.estado.ciclo - dieciseis.estado.ciclo;
          if (demora === 0) return 0;
          return demora > 2 ? 2 : 1;
        },
        explicacion: ([ocho, dieciseis]) =>
          `Con ocho acaba en el ciclo ${ocho.estado.ciclo}, y con dieciséis, en el ${dieciseis.estado.ciclo}. Cada resultado ocupa un registro nuevo hasta que se retira la instrucción que lo sustituye, y mientras tanto la siguiente no puede entrar.`,
      },
    },
    {
      id: 'cuantos-bastan',
      titulo: '¿Cuántos registros bastan?',
      invitacion:
        'Cambia el número de registros físicos y busca el menor con el que el programa ya no acaba antes.',
      configuracion: deBucle(desdeCero(8), 6),
      horizonte: 200,
      fotogramas: [0, 8, 16],
    },
  ],
};

export default registrar(mesaDelRenombrador);
