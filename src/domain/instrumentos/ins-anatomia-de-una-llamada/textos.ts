/** Lo que se dice de cada paso, antes y después de darlo. */
import { codigoDe } from './maquina.ts';
import type { Estado, Hecho, Peticion, RegistroDeDatos, Tarea } from './maquina.ts';

/** Un número como se escribe en el libro, con su signo menos y no con un guion. */
export const enTexto = (numero: number): string => (numero < 0 ? `−${-numero}` : String(numero));

export const enHexadecimal = (numero: number): string => `\`0x${numero.toString(16)}\``;

const NOMBRES_DE_ERROR: Readonly<Record<string, string>> = { '9': 'EBADF', '14': 'EFAULT', '38': 'ENOSYS' };

/** El número con el que contesta el núcleo y el nombre que le da la biblioteca: «−9, `EBADF`». */
const decirError = (errno: number): string => `−${errno}, \`${NOMBRES_DE_ERROR[errno] ?? '?'}\``;

const TAREAS: Readonly<Record<Tarea, string>> = {
  guardar: 'El núcleo guarda los registros del programa',
  'buscar-la-funcion': 'El núcleo busca el número de la petición',
  'buscar-el-archivo': 'El núcleo busca el descriptor',
  copiar: 'El núcleo va a por los bytes',
  escribir: 'El núcleo escribe en la pantalla',
  'apuntar-el-numero': 'El núcleo apunta el número del proceso',
  acabar: 'El núcleo termina el proceso',
  restaurar: 'El núcleo restaura los registros',
  volver: 'El núcleo ejecuta `sysret`',
};

/** Qué va a pasar en el siguiente paso, en pocas palabras. */
export function describirPaso(estado: Estado): string {
  if (estado.terminado) return 'Ya no queda nada por hacer';
  if (estado.tarea !== null) return TAREAS[estado.tarea];
  const instruccion = codigoDe(estado.configuracion)[estado.linea];
  return instruccion === undefined
    ? 'La biblioteca mira la respuesta'
    : `El programa ejecuta \`${instruccion.texto}\``;
}

const LLAMADAS: Readonly<Record<Peticion, string>> = {
  write: '`write`',
  getpid: '`getpid`',
  exit: '`exit`',
  inventada: 'nada',
};

const PETICIONES: Readonly<Record<number, string>> = { 1: '`write`', 39: '`getpid`', 60: '`exit`' };

function contarCarga(registro: RegistroDeDatos, valor: number): string {
  switch (registro) {
    case 'rax': {
      const peticion = PETICIONES[valor];
      return `El programa pone ${valor} en \`rax\`. Es el número de la petición, ${peticion ?? 'uno que Linux no usa'}.`;
    }
    case 'rdi':
      return valor === 0
        ? 'El programa pone 0 en `rdi`. Es el código con el que termina, y quiere decir que todo ha ido bien.'
        : `El programa pone ${valor} en \`rdi\`. Es el descriptor por el que quiere escribir.`;
    case 'rsi':
      return `El programa pone ${enHexadecimal(valor)} en \`rsi\`. Es la dirección de lo que quiere escribir.`;
    case 'rdx':
      return `El programa pone ${valor} en \`rdx\`. Son los bytes que hay que escribir.`;
  }
}

const FINALES = {
  vuelto: 'La función ya ha devuelto su resultado. No queda nada por hacer.',
  acabado: 'El proceso ya no existe.',
  estrellado: 'El ordenador está parado.',
};

export function contarHecho(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'carga':
      return contarCarga(hecho.registro, hecho.valor);
    case 'cruza':
      return `\`syscall\` sube al nivel 0 y salta al núcleo. En \`rcx\` queda la dirección de vuelta, ${enHexadecimal(hecho.vuelta)}, y en \`r11\`, las banderas. Lo que hubiera en esos dos registros se ha perdido.`;
    case 'guarda':
      return 'El núcleo copia los registros del programa en su propia pila. Hasta ahora no podía usar ninguno sin estropearlo.';
    case 'encuentra-la-funcion':
      return `El núcleo busca el ${hecho.numero} en su tabla de peticiones y encuentra ${LLAMADAS[hecho.peticion]}.`;
    case 'no-hay-funcion':
      return `El núcleo busca el ${hecho.numero} en su tabla de peticiones y no hay nada. Contesta ${decirError(38)}, sin mirar los demás registros.`;
    case 'encuentra-el-archivo':
      return `El núcleo busca el descriptor ${hecho.descriptor} entre los que tiene abiertos este programa y encuentra la pantalla.`;
    case 'no-hay-archivo':
      return `Este programa no tiene ningún descriptor ${hecho.descriptor}. El núcleo contesta ${decirError(9)}, y no llega a mirar la dirección.`;
    case 'copia':
      return hecho.deQuien === 'programa'
        ? `La dirección es del programa. El núcleo copia ${hecho.cuantos} bytes de allí en su memoria.`
        : `El núcleo no mira de quién es la dirección. Copia ${hecho.cuantos} bytes de su propia memoria como si fueran del programa.`;
    case 'no-es-suya':
      return `En la dirección ${enHexadecimal(hecho.direccion)} no hay nada del programa. El núcleo contesta ${decirError(14)}, y no copia ningún byte.`;
    case 'se-estrella':
      return `El núcleo usa la dirección ${enHexadecimal(hecho.direccion)} sin mirarla, y allí no hay nada. La excepción la ha provocado él, y se para el ordenador entero.`;
    case 'escribe':
      return `El núcleo manda ${hecho.cuantos} bytes a la pantalla y apunta un ${hecho.cuantos} como respuesta, en el sitio de \`rax\`.`;
    case 'apunta-el-numero':
      return `El núcleo apunta como respuesta ${hecho.pid}, el número de este proceso. No le han hecho falta argumentos.`;
    case 'acaba':
      return 'El núcleo termina el proceso. De esta petición no se vuelve.';
    case 'restaura':
      return 'El núcleo devuelve a los registros los valores que guardó. En `rax` va la respuesta.';
    case 'vuelve':
      return `\`sysret\` baja al nivel 3 y vuelve a la dirección que hay en \`rcx\`. El programa encuentra un ${enTexto(hecho.respuesta)} en \`rax\`.`;
    case 'traduce':
      return hecho.errno === null
        ? `La función de la biblioteca ve que ${enTexto(hecho.respuesta)} no es un error y lo devuelve tal cual.`
        : `La función de la biblioteca ve que ${enTexto(hecho.respuesta)} es un error. Guarda ${hecho.errno} en \`errno\` y devuelve −1.`;
    case 'ya-ha-terminado':
      return FINALES[hecho.como];
  }
}
