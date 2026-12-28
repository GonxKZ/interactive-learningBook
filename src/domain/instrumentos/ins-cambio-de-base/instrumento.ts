/**
 * Un entero que se escribe de varias maneras, con la cuenta a la vista.
 *
 * La ficha y las escenas van sin anotar a propósito: `comparar` y `describir` son del contrato nuevo de
 * los laboratorios, y así el instrumento vale para los dos mientras el nuevo no esté en `main`.
 */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { ConfiguracionDeBase, EstadoDeBase } from './estado.ts';
import { motor } from './motor.ts';

type UnFinal = readonly [{ readonly estado: EstadoDeBase }, ...unknown[]];

const SETENTA_Y_SIETE: ConfiguracionDeBase = {
  anchura: 8,
  patron: 77,
  conSigno: false,
  metodo: 'restos',
};

export const porRestos = {
  id: 'por-restos',
  titulo: 'Sacar las cifras dividiendo entre dos',
  invitacion:
    'Reparte 77 en dos montones iguales y apunta lo que sobra. Haz lo mismo con uno de los montones hasta que no quede nada.',
  configuracion: SETENTA_Y_SIETE,
  // Un número que llegue a 128 necesita una división más.
  horizonte: 8,
  fotogramas: [0, 1, 7],
  prediccion: {
    pregunta: '¿Por qué lado del número empiezan a salir las cifras?',
    opciones: ['Por la izquierda', 'Por la derecha'] as const,
    segun: 'esta-historia' as const,
    correcta: ([{ estado }]: UnFinal): number => (estado.filas[0]?.lugar === 0 ? 1 : 0),
    explicacion: ([{ estado }]: UnFinal): string =>
      `El primer resto dice si ${estado.patron} es par o impar, y eso solo depende del bit de la derecha, el que pesa 1. Los restos hay que leerlos del último al primero.`,
  },
};

export const deCuatroEnCuatro = {
  id: 'de-cuatro-en-cuatro',
  titulo: 'Cada cuatro bits, una cifra',
  invitacion:
    'La huella del programa de las partículas, `3bd5f`, en 32 bits. Toca una cifra o un bit para cambiarlo, y mira qué se mueve con él.',
  configuracion: { anchura: 32, patron: 0x3_bd5f, conSigno: false, metodo: 'grupos' } as const,
  // Después de cada cambio, la cuenta de los ocho grupos vuelve a empezar.
  horizonte: 200,
  fotogramas: [0, 1, 5, 8],
};

const UN_BYTE = { anchura: 8, patron: 0b1111_1011, conSigno: false, metodo: 'pesos' } as const;

export const elMismoByte = {
  id: 'el-mismo-byte',
  titulo: 'El mismo byte, leído de dos maneras',
  invitacion:
    'Cada bit que está a 1 es un escalón tan alto como lo que pesa. Con signo, el de la izquierda pesa −128 en vez de 128 y cava un hoyo. Los demás pesan lo mismo.',
  configuracion: UN_BYTE,
  comparar: {
    rotulos: ['Sin signo', 'Con signo'] as const,
    configuracion: { ...UN_BYTE, conSigno: true } as const,
  },
  horizonte: 8,
  fotogramas: [0, 1, 8],
};

const ficha = {
  id: motor.id,
  titulo: 'Un número y sus bits',
  resumen:
    'El mismo entero en decimal, en binario y en hexadecimal, con signo y sin él, y la cuenta que lleva de una escritura a otra.',
  representa: [
    'Las tres cuentas que se hacen a mano: dividir entre dos y apuntar los restos, juntar los bits de cuatro en cuatro y sumar lo que pesa cada uno.',
    'El complemento a dos en 4, 8, 16 y 32 bits, que es como guarda un entero con signo cualquier máquina para la que se compila C23.',
    'Lo que pasa al cambiar de anchura: al ensanchar se copia el signo o se ponen ceros, y al estrechar se pierden los bits de arriba.',
  ] as const,
  omite: [
    'Cómo hace la conversión un procesador. Los bits ya están en binario, y las divisiones las hace el programa que imprime el número en decimal.',
    'En qué orden van los bytes en la memoria. Aquí los bits se escriben siempre con el de más peso a la izquierda.',
    'Los números con decimales, que se guardan de otra manera.',
  ] as const,
  fuentes: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.2, párr. 2, y §6.4.4.2' },
    { recurso: 'dive-into-systems-2020-c4-signed', lugar: '§4.3.2' },
  ] as const,
};

export const instrumento = {
  ficha,
  motor,
  escenarios: [porRestos, deCuatroEnCuatro, elMismoByte] as const,
};

export default registrar(instrumento);
