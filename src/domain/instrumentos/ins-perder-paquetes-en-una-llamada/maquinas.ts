/** Lo que hace cada máquina con lo que le llega y cuando le suena la alarma. Son `cliente.py` y `servidor.py`. */
import { esAnterior, escrita, esLaMisma, losEnvios } from './estado.ts';
import type {
  Cual,
  Dicho,
  Estado,
  Fila,
  Llamada,
  Paquete,
  Paso,
  Pendiente,
  Quien,
  Suceso,
} from './estado.ts';

/** Lo que tarda un paquete en cruzar la red. */
const IDA = 1;

/** Lo que espera el cliente antes de repetir, y las veces que lo hace antes de rendirse. */
const REENVIO_DEL_CLIENTE = 100;
const INTENTOS = 4;
/** El primer sondeo va enseguida, y cada uno espera el doble que el anterior. */
const PRIMER_SONDEO = 4;
const SONDEO_MAYOR = 300_000;

/** Lo que espera el servidor un acuse antes de repetir el resultado, y las veces que lo repite. */
const REENVIO_DEL_SERVIDOR = 150;
const REPETICIONES = 4;
/** Cinco minutos sin saber de alguien. */
const OLVIDO = 300_000;

/* — La red ———————————————————————————————————————————————————————————————————————— */

export const porOrden = (uno: Pendiente, otro: Pendiente): number =>
  uno.hora - otro.hora || uno.turno - otro.turno;

const dentroDe = (estado: Estado, cuanto: number, que: Pendiente['que']): Estado => ({
  ...estado,
  cola: [...estado.cola, { hora: estado.ahora + cuanto, turno: estado.turno, que }].toSorted(porOrden),
  turno: estado.turno + 1,
});

export const sinAlarma = (estado: Estado, de: Quien): Estado => ({
  ...estado,
  cola: estado.cola.filter(({ que }) => que.tipo !== 'alarma' || que.de !== de),
});

/** Cada máquina tiene una sola. Poner otra quita la que hubiera. */
const conAlarma = (estado: Estado, de: Quien, cuanto: number): Estado =>
  dentroDe(sinAlarma(estado, de), cuanto, { tipo: 'alarma', de });

function manda(estado: Estado, de: Quien, paquete: Paquete): Estado {
  const envio = losEnvios(estado).length + 1;
  const salida = { tipo: 'envio', envio, de, hora: estado.ahora, paquete, suerte: 'en-camino' } as const;
  return dentroDe({ ...estado, diario: [...estado.diario, salida] }, IDA, {
    tipo: 'entrega',
    envio,
    copia: false,
  });
}

/* — El cliente ———————————————————————————————————————————————————————————————————— */

const conLlamada = (estado: Estado, llamada: Llamada): Estado =>
  estado.cliente === null ? estado : { ...estado, cliente: { ...estado.cliente, llamada } };

/** Todo lo que manda el cliente lleva los números de su llamada. */
function mandaElCliente(
  estado: Estado,
  llamada: Llamada,
  clase: Paquete['clase'],
  pideAcuse: boolean,
): Estado {
  const { conversacion, numero, nombre } = llamada;
  return manda(estado, 'cliente', {
    clase,
    pideAcuse,
    conversacion,
    numero,
    identificador: estado.cliente?.identificador ?? 0,
    nombre: clase === 'llamada' ? nombre : null,
    butaca: null,
  });
}

const queLeDicen = (estado: Estado, dicho: Dicho): Estado => ({
  ...estado,
  dichos: [...estado.dichos, dicho],
});

function acabaElCliente(estado: Estado, llamada: Llamada, butaca: number | null): Estado {
  const acabada = conLlamada(sinAlarma(estado, 'cliente'), { ...llamada, acabada: true });
  return queLeDicen(acabada, { nombre: llamada.nombre, butaca });
}

export function llamar(estado: Estado, nombre: string): Paso {
  const { cliente, reglas } = estado;
  if (cliente === null) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const numero = cliente.numero + 1;
  const llamada: Llamada = {
    conversacion: cliente.conversacion,
    numero,
    nombre,
    intentos: 0,
    sondeo: 0,
    acabada: false,
  };
  const con: Estado = { ...estado, cliente: { ...cliente, numero, llamada } };
  return {
    estado: conAlarma(mandaElCliente(con, llamada, 'llamada', false), 'cliente', REENVIO_DEL_CLIENTE),
    sucesos: [{ tipo: 'compra', nombre, cual: escrita(reglas, llamada) }],
  };
}

export function recibeElCliente(estado: Estado, paquete: Paquete): Paso {
  const llamada = estado.cliente?.llamada ?? null;
  const cual = escrita(estado.reglas, paquete);
  const nada = (suceso: Suceso): Paso => ({ estado, sucesos: [suceso] });
  if (llamada === null || !esLaMisma(paquete, llamada)) return nada({ tipo: 'de-otra', cual });
  if (paquete.clase === 'resultado') {
    const confirmado = paquete.pideAcuse ? mandaElCliente(estado, llamada, 'acuse', false) : estado;
    if (llamada.acabada)
      return { estado: confirmado, sucesos: [{ tipo: 'ya-lo-tenia', confirma: paquete.pideAcuse }] };
    const butaca = paquete.butaca ?? 0;
    return {
      estado: acabaElCliente(confirmado, llamada, butaca),
      sucesos: [{ tipo: 'le-dicen', nombre: llamada.nombre, butaca, cual }],
    };
  }
  if (llamada.acabada) return nada({ tipo: 'de-otra', cual });
  if (paquete.clase === 'rechazo')
    return {
      estado: acabaElCliente(estado, llamada, null),
      sucesos: [{ tipo: 'falla', nombre: llamada.nombre, porque: 'ya-no-es-el-mismo' }],
    };
  // Un acuse: la llamada ha llegado y el servidor está en ello.
  const sondeo = llamada.sondeo === 0 ? PRIMER_SONDEO : Math.min(2 * llamada.sondeo, SONDEO_MAYOR);
  return {
    estado: conAlarma(conLlamada(estado, { ...llamada, intentos: 0, sondeo }), 'cliente', sondeo),
    sucesos: [{ tipo: 'esta-en-ello', espera: sondeo }],
  };
}

/** Ha pasado el rato sin noticias. Si no sabe que la llamada llegó, la repite entera; si lo sabe, solo pregunta. */
export function venceElCliente(estado: Estado): Paso {
  const llamada = estado.cliente?.llamada ?? null;
  if (llamada === null) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  if (llamada.intentos === INTENTOS)
    return {
      estado: acabaElCliente(estado, llamada, null),
      sucesos: [{ tipo: 'falla', nombre: llamada.nombre, porque: 'no-contesta' }],
    };
  const otra = { ...llamada, intentos: llamada.intentos + 1 };
  const clase = llamada.sondeo === 0 ? 'llamada' : 'sondeo';
  const cual = escrita(estado.reglas, llamada);
  return {
    estado: conAlarma(
      mandaElCliente(conLlamada(estado, otra), otra, clase, true),
      'cliente',
      REENVIO_DEL_CLIENTE,
    ),
    sucesos: [
      clase === 'llamada' ? { tipo: 'repite', cual, nombre: llamada.nombre } : { tipo: 'pregunta', cual },
    ],
  };
}

/* — El servidor ——————————————————————————————————————————————————————————————————— */

const conFila = (estado: Estado, ultima: Fila | null): Estado =>
  estado.servidor === null ? estado : { ...estado, servidor: { ...estado.servidor, ultima } };

const respuesta = (
  { conversacion, numero, identificador }: Cual & { readonly identificador: number },
  clase: Paquete['clase'],
  butaca: number | null = null,
  pideAcuse = false,
): Paquete => ({ clase, pideAcuse, conversacion, numero, identificador, nombre: null, butaca });

/** La última llamada de este cliente ha vuelto a llegar. No se ejecuta otra vez. */
function repetida(estado: Estado, ultima: Fila): Paso {
  const { resultado, butaca, veces } = ultima;
  const contesta =
    resultado === 'guardado' ? respuesta(ultima, 'resultado', butaca, veces > 0) : respuesta(ultima, 'acuse');
  return {
    estado: manda(estado, 'servidor', contesta),
    sucesos: [{ tipo: 'repetida', cual: escrita(estado.reglas, ultima), resultado, butaca }],
  };
}

/** Vende la butaca. Si trae el identificador de otro arranque, no hace nada y la rechaza. */
function ejecuta(estado: Estado, identificador: number, ultima: Fila | null, paquete: Paquete): Paso {
  const { reglas, vendidas } = estado;
  if (reglas.comprueba && paquete.identificador !== identificador)
    return {
      estado: manda(estado, 'servidor', respuesta(paquete, 'rechazo')),
      sucesos: [{ tipo: 'rechaza', trae: paquete.identificador, tiene: identificador }],
    };
  const nombre = paquete.nombre ?? '';
  const butaca = vendidas.length + 1;
  const { conversacion, numero } = paquete;
  const fila: Fila = {
    conversacion,
    numero,
    identificador: paquete.identificador,
    butaca,
    resultado: 'en-ello',
    veces: 0,
  };
  const apuntada = conFila({ ...estado, vendidas: [...vendidas, nombre] }, fila);
  const avisa =
    paquete.pideAcuse && reglas.tarda > 0
      ? manda(apuntada, 'servidor', respuesta(paquete, 'acuse'))
      : apuntada;
  return {
    estado: conAlarma(avisa, 'servidor', reglas.tarda),
    sucesos: [
      {
        tipo: 'ejecuta',
        cual: escrita(reglas, paquete),
        nombre,
        butaca,
        otraVez: ultima !== null && esLaMisma(paquete, ultima),
      },
    ],
  };
}

export function recibeElServidor(estado: Estado, paquete: Paquete): Paso {
  const { servidor, reglas } = estado;
  if (servidor === null) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  const { ultima, identificador } = servidor;
  const cual = escrita(reglas, paquete);
  const suya = ultima !== null && esLaMisma(paquete, ultima) ? ultima : null;
  if (paquete.clase === 'acuse')
    return suya === null
      ? { estado, sucesos: [{ tipo: 'sin-fila', clase: 'acuse', cual }] }
      : {
          estado: conAlarma(conFila(estado, { ...suya, resultado: 'tirado' }), 'servidor', OLVIDO),
          sucesos: [{ tipo: 'confirmado', cual }],
        };
  if (reglas.conTabla && ultima !== null && esAnterior(paquete, ultima))
    return { estado, sucesos: [{ tipo: 'vieja', cual, ultima: escrita(reglas, ultima) }] };
  if (reglas.conTabla && suya !== null) return repetida(estado, suya);
  return paquete.clase === 'llamada'
    ? ejecuta(estado, identificador, ultima, paquete)
    : { estado, sucesos: [{ tipo: 'sin-fila', clase: paquete.clase, cual }] };
}

/** Manda el resultado y se pone una alarma, por si nadie le dice que ha llegado. */
function contesta(estado: Estado, fila: Fila, veces: number): Paso {
  const cual = escrita(estado.reglas, fila);
  const mandado = manda(estado, 'servidor', respuesta(fila, 'resultado', fila.butaca, veces > 0));
  return {
    estado: conAlarma(
      conFila(mandado, { ...fila, resultado: 'guardado', veces }),
      'servidor',
      veces < REPETICIONES ? REENVIO_DEL_SERVIDOR : OLVIDO,
    ),
    sucesos: [veces === 0 ? { tipo: 'contesta', cual, butaca: fila.butaca } : { tipo: 'recuerda', cual }],
  };
}

export function venceElServidor(estado: Estado): Paso {
  const ultima = estado.servidor?.ultima ?? null;
  if (ultima === null) return { estado, sucesos: [{ tipo: 'no-procede' }] };
  if (ultima.resultado === 'en-ello') return contesta(estado, ultima, 0);
  if (ultima.resultado === 'guardado' && ultima.veces < REPETICIONES)
    return contesta(estado, ultima, ultima.veces + 1);
  return { estado: conFila(estado, null), sucesos: [{ tipo: 'olvida' }] };
}
