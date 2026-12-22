/** Lo que se dice de cada paso, antes y después de darlo. */
import { codigoDe } from './maquina.ts';
import type { Estado, Hecho, Peticion, RegistroDeDatos, Tarea } from './maquina.ts';

/** Un número como se escribe en el libro, con su signo menos y no con un guion. */
export const enTexto = (numero: number): string => (numero < 0 ? `−${-numero}` : String(numero));

export const enHexadecimal = (numero: number): string => `\`0x${numero.toString(16)}\``;

const NOMBRES_DE_ERROR: Readonly<Record<string, string>> = { '9': 'EBADF', '14': 'EFAULT', '38': 'ENOSYS' };

/** El número con el que contesta el núcleo y el nombre que le da la biblioteca: «−9, `EBADF`». */
const decirError = (errno: number): string => `−${errno}, \`${NOMBRES_DE_ERROR[errno] ?? '?'}\``;

const contarBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

const TAREAS: Readonly<Record<Tarea, string>> = {
  'cambiar-de-pila': 'El núcleo cambia de pila',
  guardar: 'El núcleo guarda los registros del programa',
  'buscar-la-funcion': 'El núcleo busca el número de la petición',
  'buscar-el-archivo': 'El núcleo busca el descriptor',
  copiar: 'El núcleo va a por los bytes',
  escribir: 'El núcleo escribe en la pantalla',
  'apuntar-el-numero': 'El núcleo apunta el número del proceso',
  acabar: 'El núcleo termina el hilo',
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

/** Las que lleva la tabla del núcleo. */
export const PETICIONES: Readonly<Record<number, string>> = { 1: '`write`', 39: '`getpid`', 60: '`exit`' };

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

function contarCopia(cuantos: number, pedidos: number, deQuien: 'programa' | 'nucleo'): string {
  if (deQuien === 'nucleo') {
    return `El núcleo no mira de quién es la dirección. Copia ${contarBytes(cuantos)} de su propia memoria como si fueran del programa.`;
  }
  if (pedidos === 0) return 'No hay nada que copiar, así que la dirección da igual.';
  return cuantos === pedidos
    ? `La dirección es del programa. El núcleo copia ${contarBytes(cuantos)} de allí en su memoria.`
    : `El núcleo copia ${contarBytes(cuantos)} y ahí se acaba lo que tiene el programa. Le habían pedido ${pedidos}. Se queda con los que ha podido leer, y no lo cuenta como un error.`;
}

const FINALES = {
  vuelto: 'La función ya ha devuelto su resultado. No queda nada por hacer.',
  acabado: 'El proceso ya no existe.',
  estrellado: 'El núcleo se ha estrellado. Nadie va a contestar.',
};

export function contarHecho(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'carga':
      return contarCarga(hecho.registro, hecho.valor);
    case 'cruza':
      return `\`syscall\` sube al nivel 0 y salta al núcleo. En \`rcx\` queda la dirección de vuelta, ${enHexadecimal(hecho.vuelta)}, y en \`r11\`, las banderas. Lo que hubiera en esos dos registros se ha perdido.`;
    case 'cambia-de-pila':
      return '`syscall` ha dejado `rsp` como estaba, apuntando a la pila del programa. El núcleo lo apunta en un hueco que tiene para eso y pone la dirección de su pila.';
    case 'guarda':
      return 'El núcleo copia los registros del programa en su pila. Hasta ahora no podía usar ninguno sin estropearlo.';
    case 'encuentra-la-funcion':
      return `El núcleo busca el ${hecho.numero} en su tabla de peticiones y encuentra ${LLAMADAS[hecho.peticion]}.`;
    case 'no-hay-funcion':
      return `El núcleo busca el ${hecho.numero} en su tabla de peticiones y no hay nada. Contesta ${decirError(38)}, sin mirar los demás registros.`;
    case 'encuentra-el-archivo':
      return `El núcleo busca el descriptor ${hecho.descriptor} entre los que tiene abiertos este programa y encuentra la pantalla.`;
    case 'no-hay-archivo':
      return `Este programa no tiene ningún descriptor ${hecho.descriptor}. El núcleo contesta ${decirError(9)}, y no llega a mirar la dirección.`;
    case 'copia':
      return contarCopia(hecho.cuantos, hecho.pedidos, hecho.deQuien);
    case 'es-del-nucleo':
      return `La dirección ${enHexadecimal(hecho.direccion)} está en la mitad del núcleo, y ningún programa tiene nada allí. El núcleo contesta ${decirError(14)}, sin tocarla.`;
    case 'falla-la-copia':
      return `La dirección ${enHexadecimal(hecho.direccion)} podría ser del programa, así que el núcleo empieza a copiar. Allí no hay nada y salta una excepción. La rutina que copia está preparada para eso, y el núcleo contesta ${decirError(14)}.`;
    case 'se-estrella':
      return `El núcleo lee en la dirección ${enHexadecimal(hecho.direccion)} como si fuera suya, y allí no hay nada. La excepción la ha provocado él, no tiene prevista ninguna salida y se estrella.`;
    case 'escribe':
      return `El núcleo manda ${contarBytes(hecho.cuantos)} a la pantalla y apunta un ${hecho.cuantos} como respuesta, en el sitio de \`rax\`.`;
    case 'apunta-el-numero':
      return `El núcleo apunta como respuesta ${hecho.pid}, el número de este proceso. No le han hecho falta argumentos.`;
    case 'acaba':
      return 'El núcleo termina este hilo. Como el programa no tiene otro, se acaba el proceso. De esta petición no se vuelve.';
    case 'restaura':
      return 'El núcleo devuelve a los registros los valores que guardó, también a `rsp`. En `rax` va la respuesta.';
    case 'vuelve':
      return `\`sysret\` baja al nivel 3, vuelve a la dirección que hay en \`rcx\` y recupera las banderas de \`r11\`. El programa encuentra un ${enTexto(hecho.respuesta)} en \`rax\`.`;
    case 'traduce':
      return hecho.errno === null
        ? `La función de la biblioteca ve que ${enTexto(hecho.respuesta)} no es un error y lo devuelve tal cual.`
        : `La función de la biblioteca ve que ${enTexto(hecho.respuesta)} es un error. Guarda ${hecho.errno} en \`errno\` y devuelve −1.`;
    case 'ya-ha-terminado':
      return FINALES[hecho.como];
  }
}
