/** Cómo se cuenta lo que ocurre, y qué se puede hacer en cada momento. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { escrita, losEnvios } from './estado.ts';
import type { Accion, DeLaRed, Estado, Suceso } from './estado.ts';
import { conMayuscula, elPaquete, espera, milisegundos } from './palabras.ts';
import { idDeEnvio } from './piezas.ts';

/* — Lo que ha ocurrido ————————————————————————————————————————————————————————————— */

function alRepetirse({ cual, resultado, butaca }: Suceso & { readonly tipo: 'repetida' }): string {
  const igual = `La última que tiene apuntada el servidor es también la ${cual}, así que cree que es la misma.`;
  if (resultado === 'guardado')
    return `${igual} No la ejecuta. Manda el resultado que guardaba, la butaca ${butaca}.`;
  return resultado === 'en-ello'
    ? `${igual} No ha acabado con ella, y contesta con un acuse.`
    : `${igual} Ya ha tirado el resultado, y contesta con un acuse, como si siguiera en ello.`;
}

function alVolver({ quien, conversacion, identificador }: Suceso & { readonly tipo: 'vuelve' }): string {
  if (quien === 'servidor')
    return `El servidor vuelve con la tabla vacía. Su taquilla es ahora la ${identificador}.`;
  return conversacion === null
    ? 'El cliente vuelve. No se acuerda de por qué número iba, y empieza por el 1.'
    : `El cliente vuelve y empieza por el 1, en la conversación ${conversacion}.`;
}

function alApagarse({ quien, aMedias }: Suceso & { readonly tipo: 'se-apaga' }): string {
  if (quien === 'servidor') return 'Se apaga el servidor, y con él se pierde la tabla.';
  return aMedias === null
    ? 'Se apaga el cliente.'
    : `Se apaga el cliente mientras esperaba. ${aMedias} no sabe si tiene entrada.`;
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'compra':
      return `${suceso.nombre} compra una entrada. El cliente manda la llamada ${suceso.cual}.`;
    case 'ejecuta':
      return suceso.otraVez
        ? `Llega otra vez la llamada ${suceso.cual}. El servidor no mira si ya la había hecho, y le vende a ${suceso.nombre} la butaca ${suceso.butaca}.`
        : `La llamada ${suceso.cual} es nueva. El servidor la apunta y le vende a ${suceso.nombre} la butaca ${suceso.butaca}.`;
    case 'vieja':
      return `Llega la llamada ${suceso.cual}, y la última apuntada es la ${suceso.ultima}. Al servidor le parece vieja y la tira sin contestar.`;
    case 'repetida':
      return alRepetirse(suceso);
    case 'rechaza':
      return `La llamada es para la taquilla ${suceso.trae}, y la de ahora es la ${suceso.tiene}. El servidor la rechaza sin ejecutarla.`;
    case 'confirmado':
      return `El cliente ya tiene el resultado. El servidor lo tira y se queda con el número, ${suceso.cual}.`;
    case 'sin-fila':
      return `El servidor no tiene apuntada la ${suceso.cual}, y no contesta.`;
    case 'contesta':
      return `El servidor acaba la ${suceso.cual} y manda el resultado, la butaca ${suceso.butaca}.`;
    case 'recuerda':
      return `Nadie ha dicho que haya llegado el resultado ${suceso.cual}. El servidor lo repite y pide un acuse.`;
    case 'olvida':
      return 'Cinco minutos sin saber nada del cliente. El servidor borra su fila.';
    case 'le-dicen':
      return `Llega el resultado ${suceso.cual}. A ${suceso.nombre} le dicen que tiene la butaca ${suceso.butaca}.`;
    case 'ya-lo-tenia':
      return suceso.confirma
        ? 'El cliente ya tenía ese resultado. Manda el acuse que le piden.'
        : 'El cliente ya tenía ese resultado, y no hace nada.';
    case 'esta-en-ello':
      return `La llamada ha llegado y el servidor está en ello. El cliente volverá a preguntar dentro de ${espera(suceso.espera)}.`;
    case 'rechazada':
      return `El servidor ya no es el de antes, y no se sabe si el otro llegó a hacer la compra. Es lo que le dicen a ${suceso.nombre}.`;
    case 'de-otra':
      return `Es de la ${suceso.cual}, que para el cliente ya acabó. No hace caso.`;
    case 'se-pierde':
      return `Se pierde ${elPaquete(suceso.clase, suceso.cual)}.`;
    case 'nadie':
      return `Llega ${elPaquete(suceso.clase, suceso.cual)}, y la máquina está apagada.`;
    case 'repite':
      return `Cien milisegundos sin noticias. El cliente repite la llamada ${suceso.cual}, y ahora pide un acuse.`;
    case 'pregunta':
      return `El cliente pregunta si siguen con la ${suceso.cual}.`;
    case 'se-rinde':
      return `Ha insistido cuatro veces y nadie contesta. A ${suceso.nombre} le dicen que no se sabe si tiene entrada.`;
    case 'se-apaga':
      return alApagarse(suceso);
    case 'vuelve':
      return alVolver(suceso);
    case 'no-procede':
      return 'Eso ahora no puede ocurrir.';
  }
}

/** Las piezas que cambian con cada cosa. */
function cambian(suceso: Suceso): readonly IdPieza[] {
  const suyo = 'envio' in suceso ? [idDeEnvio(suceso.envio)] : [];
  switch (suceso.tipo) {
    case 'compra':
    case 'repite':
    case 'pregunta':
      return ['cliente', 'red'];
    case 'ejecuta':
      return [...suyo, 'servidor/tabla', 'servidor/butacas', 'servidor', 'red'];
    case 'repetida':
    case 'rechaza':
    case 'ya-lo-tenia':
      return [...suyo, 'red'];
    case 'confirmado':
      return [...suyo, 'servidor/tabla', 'servidor'];
    case 'contesta':
    case 'recuerda':
      return ['servidor', 'red'];
    case 'olvida':
      return ['servidor/tabla', 'servidor'];
    case 'le-dicen':
    case 'rechazada':
      return [...suyo, 'cliente/gente', 'cliente'];
    case 'se-rinde':
      return ['cliente/gente', 'cliente'];
    case 'esta-en-ello':
      return [...suyo, 'cliente'];
    case 'se-apaga':
    case 'vuelve':
      return [suceso.quien];
    case 'vieja':
    case 'sin-fila':
    case 'de-otra':
    case 'se-pierde':
    case 'nadie':
      return suyo;
    case 'no-procede':
      return [];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: cambian(suceso) });

/* — Lo que puede ocurrir ———————————————————————————————————————————————————————————— */

function alSonar({ cliente, servidor, reglas, cola: [primero] }: Estado): string {
  if (primero?.que.tipo !== 'alarma') return 'No suena ninguna alarma';
  const cuando = `A los ${milisegundos(primero.hora)}`;
  const llamada = cliente?.llamada ?? null;
  const ultima = servidor?.ultima ?? null;
  if (primero.que.de === 'cliente') {
    if (llamada === null || llamada.intentos === 4) return `${cuando}, el cliente se rinde`;
    return `${cuando}, el cliente ${llamada.sondeo === 0 ? 'repite' : 'pregunta por'} la llamada ${escrita(reglas, llamada)}`;
  }
  if (ultima?.resultado === 'en-ello')
    return `${cuando}, el servidor acaba la llamada ${escrita(reglas, ultima)}`;
  return ultima?.resultado === 'guardado' && ultima.veces < 4
    ? `${cuando}, el servidor repite el resultado ${escrita(reglas, ultima)}`
    : `${cuando}, el servidor borra la fila`;
}

function alPaquete(tipo: DeLaRed['tipo'], estado: Estado): string {
  const que = estado.cola[0]?.que;
  const envio =
    que?.tipo === 'entrega' ? losEnvios(estado).find((uno) => uno.envio === que.envio) : undefined;
  if (que?.tipo !== 'entrega' || envio === undefined) return 'No hay ningún paquete en camino';
  const cual = elPaquete(envio.paquete.clase, escrita(estado.reglas, envio.paquete));
  if (tipo === 'se-pierde') return `Se pierde ${cual}`;
  if (tipo === 'dos-veces') return `${conMayuscula(cual)} llega dos veces`;
  return que.copia ? `Llega otra vez ${cual}` : `Llega ${cual}`;
}

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'compra':
      return `${accion.nombre} compra una entrada`;
    case 'se-apaga':
      return `Se apaga el ${accion.quien}`;
    case 'vuelve':
      return `Se enciende el ${accion.quien}`;
    case 'suena':
      return alSonar(estado);
    case 'llega':
    case 'se-pierde':
    case 'dos-veces':
      return alPaquete(accion.tipo, estado);
  }
}
