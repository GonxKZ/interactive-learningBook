/** Lo que se puede tocar: el cliente, los últimos paquetes y el servidor, con su fila y sus butacas. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { alarmaDe, elOtro, escrita, estaEsperando, losEnvios } from './estado.ts';
import type { Clase, Envio, Estado, Paquete, Renglon, Suerte } from './estado.ts';
import { cuantos, milisegundos } from './palabras.ts';

export const idDeEnvio = (envio: number): IdPieza => `red/paquete-${envio}`;
export const piezas = (): readonly IdPieza[] => ['cliente', 'red', 'servidor'];

/** Los renglones del diario que caben en el dibujo. */
export const VENTANA = 6;
export const losUltimos = ({ diario }: Pick<Estado, 'diario'>): readonly Renglon[] => diario.slice(-VENTANA);

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const siHay = (nombre: string, hora: number | null): readonly Cifra[] =>
  hora === null ? [] : [cifra(nombre, milisegundos(hora))];

/* — El cliente ———————————————————————————————————————————————————————————————————— */

/** Lo que sabe alguien de su entrada: el número de butaca, que no se sabe, o todavía nada. */
export function loQueSabe({ dichos }: Estado, nombre: string): string {
  const dicho = dichos.find((uno) => uno.nombre === nombre);
  if (dicho === undefined) return '';
  return dicho.butaca === null ? '¿?' : String(dicho.butaca);
}

function delCliente(estado: Estado): PiezaViva {
  const { cliente, reglas } = estado;
  const base = {
    id: 'cliente',
    padre: null,
    nombre: 'El cliente',
    partes: ['cliente/gente'],
    relaciones: [],
  };
  if (cliente === null)
    return {
      ...base,
      valor: 'apagado',
      explicacion: 'Al apagarse se le olvida todo: por qué número iba y para quién estaba comprando.',
    };
  const { llamada, identificador } = cliente;
  return {
    ...base,
    valor:
      llamada === null
        ? 'recién encendido'
        : `${estaEsperando(cliente) ? 'espera' : 'ha acabado'} la llamada ${escrita(reglas, llamada)}, de ${llamada.nombre}`,
    explicacion: reglas.conConversacion
      ? 'Numera las llamadas desde el 1. Delante va la conversación, que cambia cada vez que arranca.'
      : 'Numera las llamadas, y cada vez que arranca empieza otra vez por el 1.',
    cifras: [
      cifra('Identificador de la taquilla', String(identificador)),
      ...siHay('Si nadie contesta, sigue a los', alarmaDe(estado, 'cliente')),
    ],
  };
}

function deLaGente(estado: Estado): PiezaViva {
  const { compradores, dichos } = estado;
  return {
    id: 'cliente/gente',
    padre: 'cliente',
    nombre: 'Lo que le han dicho a cada uno',
    valor:
      dichos.length === 0
        ? 'todavía nada a nadie'
        : dichos
            .map(({ nombre, butaca }) => `${nombre}, ${butaca === null ? 'no se sabe' : `la ${butaca}`}`)
            .join('; '),
    explicacion:
      'A quien no le contestan le dicen que no se sabe. Puede que su entrada esté vendida y puede que no.',
    cifras: [cifra('Faltan por comprar', String(compradores.length - dichos.length))],
    partes: [],
    relaciones: [],
  };
}

/* — El servidor ——————————————————————————————————————————————————————————————————— */

const DEL_RESULTADO = {
  'en-ello': 'todavía sin resultado',
  guardado: 'con el resultado guardado',
  tirado: 'con el resultado tirado',
} as const;

function delServidor(estado: Estado): PiezaViva {
  const { servidor } = estado;
  return {
    id: 'servidor',
    padre: null,
    nombre: 'El servidor',
    valor: servidor === null ? 'apagado' : `la taquilla es la ${servidor.identificador}`,
    explicacion:
      servidor === null
        ? 'Al apagarse pierde la tabla. Las ventas no, porque están en el disco.'
        : 'El identificador sale del reloj al arrancar. El cliente lo pone en todos los paquetes.',
    cifras: siHay('Le suena la alarma a los', alarmaDe(estado, 'servidor')),
    partes: ['servidor/tabla', 'servidor/butacas'],
    relaciones: [],
  };
}

function deLaTabla({ servidor, reglas }: Estado): PiezaViva {
  const ultima = servidor?.ultima ?? null;
  return {
    id: 'servidor/tabla',
    padre: 'servidor',
    nombre: 'La fila de este cliente',
    valor: ultima === null ? 'vacía' : `${escrita(reglas, ultima)}, ${DEL_RESULTADO[ultima.resultado]}`,
    explicacion: reglas.conTabla
      ? 'El número de su última llamada, y el resultado hasta que el cliente dice que le ha llegado.'
      : 'El servidor no la mira antes de vender. Si una llamada le llega dos veces, vende dos entradas.',
    cifras: ultima === null ? [] : [cifra('Resultado', `la butaca ${ultima.butaca}`)],
    partes: [],
    relaciones: [],
  };
}

function deLasButacas({ vendidas }: Estado): PiezaViva {
  return {
    id: 'servidor/butacas',
    padre: 'servidor',
    nombre: 'Las butacas vendidas',
    valor: vendidas.length === 0 ? 'ninguna' : vendidas.map((de, i) => `la ${i + 1}, ${de}`).join('; '),
    explicacion: 'Están apuntadas en el disco, y un apagón no las borra.',
    partes: [],
    relaciones: [],
  };
}

/* — La red ———————————————————————————————————————————————————————————————————————— */

const PARA_QUE: Readonly<Record<Clase, string>> = {
  llamada: 'Pide una entrada. Si nadie contesta, el cliente la vuelve a mandar con los mismos números.',
  resultado: 'Lleva la butaca, y dice de paso que la llamada había llegado.',
  acuse: 'Solo dice que algo ha llegado. No lleva datos.',
  sondeo: 'Pregunta si el servidor sigue ahí. El cliente ya sabe que la llamada llegó.',
  rechazo: 'La llamada era para una taquilla que ya no existe, y no se ha ejecutado.',
};

const QUE_HA_SIDO: Readonly<Record<Suerte, string>> = {
  'en-camino': 'en camino',
  llega: 'ha llegado',
  tirado: 'ha llegado, y lo han tirado',
  'se-pierde': 'se ha perdido',
  'falta-otra': 'ha llegado, y falta otra copia',
  'dos-veces': 'ha llegado dos veces',
  nadie: 'ha llegado a una máquina apagada',
};

const CABECERA = 24;
/** Un nombre va con su longitud delante, en cuatro bytes, y aquí ninguno lleva tildes. Una butaca ocupa otros cuatro. */
const loQueMide = ({ nombre, butaca }: Paquete): number =>
  CABECERA + (nombre === null ? 0 : 4 + nombre.length) + (butaca === null ? 0 : 4);

function delEnvio({ reglas }: Estado, { envio, de, hora, paquete, suerte }: Envio): PiezaViva {
  const { clase, pideAcuse, conversacion, numero, identificador, nombre, butaca } = paquete;
  const hacia = elOtro(de);
  return {
    id: idDeEnvio(envio),
    padre: 'red',
    nombre: `Paquete ${envio}, ${clase} ${escrita(reglas, paquete)}`,
    valor: `${QUE_HA_SIDO[suerte]}${pideAcuse ? ', y pide acuse' : ''}`,
    explicacion: PARA_QUE[clase],
    cifras: [
      cifra('Sale a los', milisegundos(hora)),
      ...(reglas.conConversacion ? [cifra('Conversación', String(conversacion))] : []),
      cifra('Número', String(numero)),
      cifra('Identificador', String(identificador)),
      ...(nombre === null ? [] : [cifra('Datos', nombre)]),
      ...(butaca === null ? [] : [cifra('Datos', `butaca ${butaca}`)]),
      cifra('Mide', `${loQueMide(paquete)} bytes`),
    ],
    partes: [],
    relaciones: [{ tipo: 'alimenta', hacia, explicacion: `Va hacia el ${hacia}.` }],
  };
}

function deLaRed(estado: Estado): PiezaViva {
  const envios = losEnvios(estado).length;
  return {
    id: 'red',
    padre: null,
    nombre: 'La red',
    valor: cuantos(envios, 'paquete', 'paquetes'),
    explicacion: 'Cada paquete tarda 1 ms en cruzar. Si se pierde, nadie avisa a quien lo mandó.',
    cifras: [cifra('Han pasado', milisegundos(estado.ahora))],
    partes: losUltimos(estado).flatMap((uno) => (uno.tipo === 'envio' ? [idDeEnvio(uno.envio)] : [])),
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'cliente':
      return delCliente(estado);
    case 'cliente/gente':
      return deLaGente(estado);
    case 'servidor':
      return delServidor(estado);
    case 'servidor/tabla':
      return deLaTabla(estado);
    case 'servidor/butacas':
      return deLasButacas(estado);
    case 'red':
      return deLaRed(estado);
    default: {
      const suyo = losUltimos(estado).find((uno) => uno.tipo === 'envio' && idDeEnvio(uno.envio) === id);
      return suyo?.tipo === 'envio' ? delEnvio(estado, suyo) : null;
    }
  }
}
