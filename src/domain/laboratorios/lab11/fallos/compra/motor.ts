/**
 * La saga de una compra, mensaje a mensaje. Lo que no está decidido es qué mensaje llega antes, cuál se
 * pierde y cuál llega dos veces: `alternativasDeCompra` los da todos, y así se pueden recorrer todas las
 * historias posibles.
 *
 * El coordinador se puede cansar de esperar cuando la respuesta todavía está en camino. De ahí salen los dos
 * problemas de verdad: que un servicio reciba dos veces la misma petición, y que la anulación de un paso
 * llegue antes que la petición de ese mismo paso.
 */
import type {
  AccionDeCompra,
  ClaseDeMensaje,
  ConfiguracionDeCompra,
  EstadoDeCompra,
  EstadoDeServicio,
  Mensaje,
  Servicio,
  SucesoDeCompra,
} from './tipos.ts';
import { SERVICIOS } from './tipos.ts';

export interface TransicionDeCompra {
  readonly estado: EstadoDeCompra;
  readonly sucesos: readonly SucesoDeCompra[];
}

const ULTIMO = SERVICIOS.length - 1;

const servicioDelPaso = (paso: number): Servicio => SERVICIOS[paso] ?? 'pedidos';
const pasoDe = (servicio: Servicio): number => SERVICIOS.indexOf(servicio);

export function iniciarCompra(configuracion: ConfiguracionDeCompra): EstadoDeCompra {
  const uno = (servicio: Servicio): EstadoDeServicio => ({
    encendido: !configuracion.apagados.includes(servicio),
    hechas: 0,
    compensadas: 0,
    recuerdo: 'nada',
  });
  return {
    modo: 'compra',
    configuracion,
    fase: 'sin-empezar',
    paso: 0,
    pedidas: 0,
    servicios: {
      pedidos: uno('pedidos'),
      almacen: uno('almacen'),
      pagos: uno('pagos'),
      envios: uno('envios'),
    },
    enCamino: [],
    guardados: [],
    copias: {},
    quedan: configuracion.percances,
    ms: 0,
  };
}

/** Lo que queda hecho de un paso después de restar sus compensaciones. */
export const saldo = ({ servicios }: EstadoDeCompra, servicio: Servicio): number =>
  servicios[servicio].hechas - servicios[servicio].compensadas;

const haAcabado = ({ fase }: EstadoDeCompra): boolean => fase === 'completa' || fase === 'anulada';

/** Si la compra ha acabado y ya no queda ningún mensaje que pueda cambiar nada. */
export const quieta = (estado: EstadoDeCompra): boolean =>
  haAcabado(estado) && estado.enCamino.length === 0 && estado.guardados.length === 0;

/** Los que contestan van al coordinador, que no se apaga; los que piden, a su servicio. */
const vaAlCoordinador = ({ clase }: Mensaje): boolean => clase !== 'haz' && clase !== 'deshaz';

const puedeLlegar = ({ servicios }: EstadoDeCompra, mensaje: Mensaje): boolean =>
  vaAlCoordinador(mensaje) || servicios[mensaje.servicio].encendido;

const DE_IDA: readonly ClaseDeMensaje[] = ['haz', 'hecho', 'no-puedo'];

/** Si es lo que el coordinador ha pedido en este paso, o su respuesta. */
const loEspera = ({ fase, paso }: EstadoDeCompra, { clase, servicio }: Mensaje): boolean =>
  servicio === servicioDelPaso(paso) &&
  (fase === 'adelante' ? DE_IDA.includes(clase) : fase === 'atras' && !DE_IDA.includes(clase));

/**
 * Si está en camino la petición por la que se espera, o su respuesta. Una petición a un servicio apagado no
 * cuenta: nadie la va a contestar. Una anulación sí, porque el coordinador insiste hasta que se la acepten.
 */
const hayRespuestaEnCamino = (estado: EstadoDeCompra): boolean =>
  estado.enCamino.some(
    (mensaje) => loEspera(estado, mensaje) && (estado.fase === 'atras' || puedeLlegar(estado, mensaje)),
  );

/** Si hay alguien a quien se le pueda acabar la paciencia. */
const alguienEspera = (estado: EstadoDeCompra): boolean =>
  estado.configuracion.reparto === 'coreografia'
    ? estado.guardados.length > 0
    : estado.fase === 'adelante' || estado.fase === 'atras';

function puedeVencer(estado: EstadoDeCompra): boolean {
  if (!alguienEspera(estado)) return false;
  if (estado.configuracion.reparto === 'coreografia' || !hayRespuestaEnCamino(estado)) return true;
  return estado.fase === 'adelante' && estado.quedan.prisas > 0;
}

export function alternativasDeCompra(estado: EstadoDeCompra): readonly AccionDeCompra[] {
  const { fase, enCamino, quedan, servicios } = estado;
  return [
    ...(fase === 'sin-empezar' ? [{ tipo: 'compra' } as const] : []),
    ...enCamino.flatMap((mensaje): AccionDeCompra[] => [
      ...(puedeLlegar(estado, mensaje) ? [{ tipo: 'entrega', mensaje: mensaje.id } as const] : []),
      ...(quedan.perdidos > 0 ? [{ tipo: 'pierde', mensaje: mensaje.id } as const] : []),
      ...(quedan.duplicados > 0 ? [{ tipo: 'duplica', mensaje: mensaje.id } as const] : []),
    ]),
    ...(puedeVencer(estado) ? [{ tipo: 'vence' } as const] : []),
    ...SERVICIOS.filter((servicio) => !servicios[servicio].encendido).map(
      (servicio) => ({ tipo: 'enciende', servicio }) as const,
    ),
  ];
}

/** El piloto cumple su plan, y si no tiene nada que hacer con un mensaje, lo entrega en orden de salida. */
export function siguienteDeCompra(estado: EstadoDeCompra): AccionDeCompra | null {
  const { pierde, duplica, retrasa } = estado.configuracion.piloto;
  const posibles = alternativasDeCompra(estado);
  return (
    posibles.find(
      (accion) =>
        (accion.tipo === 'pierde' && pierde.includes(accion.mensaje)) ||
        (accion.tipo === 'duplica' && duplica.includes(accion.mensaje)),
    ) ??
    posibles.find(({ tipo }) => tipo === 'compra') ??
    posibles.find((accion) => accion.tipo === 'entrega' && !retrasa.includes(accion.mensaje)) ??
    posibles.find(({ tipo }) => tipo === 'vence') ??
    posibles.find(({ tipo }) => tipo === 'enciende') ??
    posibles.find(({ tipo }) => tipo === 'entrega') ??
    null
  );
}

const nada = (estado: EstadoDeCompra, porque: string): TransicionDeCompra => ({
  estado,
  sucesos: [{ tipo: 'no-procede', porque }],
});

/** Pone en camino un mensaje nuevo, con su número. */
function mandar(
  estado: EstadoDeCompra,
  clase: ClaseDeMensaje,
  servicio: Servicio,
): { readonly estado: EstadoDeCompra; readonly mensaje: Mensaje } {
  const familia = `${clase}-${servicio}`;
  const numero = (estado.copias[familia] ?? 0) + 1;
  const mensaje: Mensaje = { id: `${familia}-${numero}`, clase, servicio };
  return {
    mensaje,
    estado: {
      ...estado,
      enCamino: [...estado.enCamino, mensaje],
      copias: { ...estado.copias, [familia]: numero },
    },
  };
}

/** La red hace otro igual. Es una copia del que salió, aunque se haya copiado de otra copia. */
function copiar(
  estado: EstadoDeCompra,
  mensaje: Mensaje,
): { readonly estado: EstadoDeCompra; readonly copia: Mensaje } {
  const original = mensaje.id.replace(/-copia-\d+$/u, '');
  const numero = (estado.copias[original] ?? 0) + 1;
  const copia: Mensaje = { ...mensaje, id: `${original}-copia-${numero}` };
  return {
    copia,
    estado: {
      ...estado,
      enCamino: [...estado.enCamino, copia],
      copias: { ...estado.copias, [original]: numero },
    },
  };
}

/** Pide algo a un servicio y se queda en su paso. */
function pedir(estado: EstadoDeCompra, clase: 'haz' | 'deshaz', paso: number): TransicionDeCompra {
  const { estado: despues, mensaje } = mandar(estado, clase, servicioDelPaso(paso));
  return {
    estado: { ...despues, fase: clase === 'haz' ? 'adelante' : 'atras', paso, pedidas: 1 },
    sucesos: [{ tipo: 'sale', mensaje, reparto: estado.configuracion.reparto }],
  };
}

const terminar = (estado: EstadoDeCompra, fase: 'completa' | 'anulada'): TransicionDeCompra => ({
  estado: { ...estado, fase, pedidas: 0 },
  sucesos: [{ tipo: 'termina', fase, reparto: estado.configuracion.reparto }],
});

const seguirAdelante = (estado: EstadoDeCompra, paso: number): TransicionDeCompra =>
  paso === ULTIMO ? terminar(estado, 'completa') : pedir(estado, 'haz', paso + 1);

/** Compensa lo que va antes de `paso`, empezando por lo último. */
const seguirAtras = (estado: EstadoDeCompra, paso: number): TransicionDeCompra =>
  paso === 0 ? terminar(estado, 'anulada') : pedir(estado, 'deshaz', paso - 1);

const encadenar = (
  antes: readonly SucesoDeCompra[],
  { estado, sucesos }: TransicionDeCompra,
): TransicionDeCompra => ({ estado, sucesos: [...antes, ...sucesos] });

const cambiarServicio = (
  estado: EstadoDeCompra,
  servicio: Servicio,
  cambios: Partial<EstadoDeServicio>,
): EstadoDeCompra => ({
  ...estado,
  servicios: { ...estado.servicios, [servicio]: { ...estado.servicios[servicio], ...cambios } },
});

type Desenlace = 'hecho' | 'no-puedo' | 'deshecho';

/** Lo que hace un servicio con una petición, qué contesta y si es la primera vez que la atiende. */
function atender(
  estado: EstadoDeCompra,
  { clase, servicio }: Mensaje,
): {
  readonly estado: EstadoDeCompra;
  readonly suceso: SucesoDeCompra;
  readonly desenlace: Desenlace;
  readonly esNuevo: boolean;
} {
  const { claves, recuerdaAnuladas, rechazan, precio } = estado.configuracion;
  const { hechas, compensadas, recuerdo } = estado.servicios[servicio];
  const recordar = (nuevo: EstadoDeServicio['recuerdo']): Partial<EstadoDeServicio> =>
    claves ? { recuerdo: nuevo } : {};

  if (clase === 'haz') {
    if (recuerdo !== 'nada') {
      return {
        estado,
        suceso: { tipo: 'ya-lo-sabia', servicio, recuerdo, pedian: 'haz' },
        desenlace: recuerdo === 'hecha' ? 'hecho' : 'no-puedo',
        esNuevo: false,
      };
    }
    if (rechazan.includes(servicio)) {
      return {
        estado: cambiarServicio(estado, servicio, recordar('rechazada')),
        suceso: { tipo: 'rechaza', servicio },
        desenlace: 'no-puedo',
        esNuevo: true,
      };
    }
    return {
      estado: cambiarServicio(estado, servicio, { hechas: hechas + 1, ...recordar('hecha') }),
      suceso: { tipo: 'hace', servicio, vez: hechas + 1, precio },
      desenlace: 'hecho',
      esNuevo: true,
    };
  }

  if (claves && recuerdo === 'nada') {
    return {
      estado: recuerdaAnuladas ? cambiarServicio(estado, servicio, { recuerdo: 'anulada' }) : estado,
      suceso: { tipo: 'nada-que-compensar', servicio, loApunta: recuerdaAnuladas },
      desenlace: 'deshecho',
      esNuevo: true,
    };
  }
  if (recuerdo === 'anulada' || recuerdo === 'rechazada') {
    return {
      estado,
      suceso: { tipo: 'ya-lo-sabia', servicio, recuerdo, pedian: 'deshaz' },
      desenlace: 'deshecho',
      esNuevo: false,
    };
  }
  return {
    estado: cambiarServicio(estado, servicio, { compensadas: compensadas + 1, ...recordar('anulada') }),
    suceso: { tipo: 'compensa', servicio, vez: compensadas + 1, precio, deMas: compensadas >= hechas },
    desenlace: 'deshecho',
    esNuevo: true,
  };
}

/** Sin coordinador, lo que un servicio acaba de hacer es la señal para el siguiente. */
function propagar(estado: EstadoDeCompra, paso: number, desenlace: Desenlace): TransicionDeCompra {
  if (desenlace === 'hecho') return seguirAdelante(estado, paso);
  if (desenlace === 'deshecho') return seguirAtras(estado, paso);
  return encadenar([{ tipo: 'da-la-vuelta', servicio: servicioDelPaso(paso) }], seguirAtras(estado, paso));
}

function llegarAlServicio(estado: EstadoDeCompra, mensaje: Mensaje): TransicionDeCompra {
  const { estado: atendido, suceso, desenlace, esNuevo } = atender(estado, mensaje);
  if (estado.configuracion.reparto === 'orquestacion') {
    const { estado: despues, mensaje: respuesta } = mandar(atendido, desenlace, mensaje.servicio);
    return { estado: despues, sucesos: [suceso, { tipo: 'responde', mensaje: respuesta }] };
  }
  // Un aviso repetido ya provocó en su día el siguiente: no hay que volver a mandarlo.
  if (!esNuevo) return { estado: atendido, sucesos: [suceso] };
  return encadenar([suceso], propagar(atendido, pasoDe(mensaje.servicio), desenlace));
}

function llegarAlCoordinador(estado: EstadoDeCompra, mensaje: Mensaje): TransicionDeCompra {
  const { paso } = estado;
  if (!loEspera(estado, mensaje)) return { estado, sucesos: [{ tipo: 'llega-tarde', mensaje }] };
  const seEntera = { tipo: 'se-entera', mensaje } as const;
  switch (mensaje.clase) {
    case 'hecho':
      return encadenar([seEntera], seguirAdelante(estado, paso));
    case 'deshecho':
      return encadenar([seEntera], seguirAtras(estado, paso));
    case 'no-puedo':
    case 'haz':
    case 'deshaz':
      return encadenar(
        [seEntera, { tipo: 'da-la-vuelta', servicio: mensaje.servicio }],
        seguirAtras(estado, paso),
      );
  }
}

const sinMensaje = (estado: EstadoDeCompra, id: string): EstadoDeCompra => ({
  ...estado,
  enCamino: estado.enCamino.filter((otro) => otro.id !== id),
});

function vencer(estado: EstadoDeCompra): TransicionDeCompra {
  const { configuracion, fase, paso, pedidas, quedan, guardados } = estado;
  const { reparto, plazoMs, intentos } = configuracion;
  const [guardado, ...resto] = guardados;
  const esperado = { ...estado, ms: estado.ms + plazoMs };
  if (reparto === 'coreografia' && guardado !== undefined) {
    const { servicio, clase } = guardado;
    const { estado: despues, mensaje } = mandar({ ...esperado, guardados: resto }, clase, servicio);
    return {
      estado: despues,
      sucesos: [
        {
          tipo: 'vence-el-plazo',
          servicio,
          pedidas: 1,
          seRinde: false,
          anulaba: clase === 'deshaz',
          reparto,
        },
        { tipo: 'sale', mensaje, reparto },
      ],
    };
  }
  const conPrisa = hayRespuestaEnCamino(estado)
    ? { ...esperado, quedan: { ...quedan, prisas: Math.max(0, quedan.prisas - 1) } }
    : esperado;
  const servicio = servicioDelPaso(paso);
  const seRinde = fase === 'adelante' && pedidas >= intentos;
  const aviso = {
    tipo: 'vence-el-plazo',
    servicio,
    pedidas,
    seRinde,
    anulaba: fase === 'atras',
    reparto,
  } as const;
  if (seRinde) {
    // No sabe si el servicio llegó a hacerlo, así que empieza por compensar este mismo paso.
    return encadenar([aviso, { tipo: 'da-la-vuelta', servicio }], pedir(conPrisa, 'deshaz', paso));
  }
  const { estado: despues, mensaje } = mandar(conPrisa, fase === 'adelante' ? 'haz' : 'deshaz', servicio);
  return {
    estado: { ...despues, pedidas: pedidas + 1 },
    sucesos: [aviso, { tipo: 'sale', mensaje, reparto }],
  };
}

const gastar = (estado: EstadoDeCompra, cual: 'perdidos' | 'duplicados'): EstadoDeCompra => ({
  ...estado,
  quedan: { ...estado.quedan, [cual]: Math.max(0, estado.quedan[cual] - 1) },
});

function conMensaje(
  estado: EstadoDeCompra,
  { tipo, mensaje: id }: Extract<AccionDeCompra, { readonly mensaje: string }>,
): TransicionDeCompra {
  const mensaje = estado.enCamino.find((otro) => otro.id === id);
  if (mensaje === undefined)
    return nada(estado, 'Ese mensaje no está en camino: ya llegó, se perdió o no salió.');
  switch (tipo) {
    case 'entrega': {
      if (!puedeLlegar(estado, mensaje)) {
        return nada(
          estado,
          'El servicio está apagado y no recibe nada. Enciéndelo o deja que venza el plazo.',
        );
      }
      const recibido = { ...sinMensaje(estado, id), ms: estado.ms + estado.configuracion.viajeMs };
      return vaAlCoordinador(mensaje)
        ? llegarAlCoordinador(recibido, mensaje)
        : llegarAlServicio(recibido, mensaje);
    }
    case 'pierde': {
      const sinEl = gastar(sinMensaje(estado, id), 'perdidos');
      const loGuardaLaCola = estado.configuracion.reparto === 'coreografia';
      const leFalta = !loEspera(estado, mensaje)
        ? 'nada'
        : hayRespuestaEnCamino(sinEl)
          ? 'queda-otro'
          : 'la-respuesta';
      return {
        estado: loGuardaLaCola ? { ...sinEl, guardados: [...sinEl.guardados, mensaje] } : sinEl,
        sucesos: [{ tipo: 'se-pierde', mensaje, reparto: estado.configuracion.reparto, leFalta }],
      };
    }
    case 'duplica': {
      const { estado: despues, copia } = copiar(gastar(estado, 'duplicados'), mensaje);
      return { estado: despues, sucesos: [{ tipo: 'se-duplica', mensaje, copia }] };
    }
  }
}

export function avanzarCompra(estado: EstadoDeCompra, accion: AccionDeCompra): TransicionDeCompra {
  switch (accion.tipo) {
    case 'compra': {
      if (estado.fase !== 'sin-empezar') return nada(estado, 'El cliente ya ha pulsado «comprar».');
      const { estado: despues, mensaje } = mandar(estado, 'haz', 'pedidos');
      return {
        estado: { ...despues, fase: 'adelante', pedidas: 1 },
        sucesos: [{ tipo: 'compra', mensaje, reparto: estado.configuracion.reparto }],
      };
    }
    case 'entrega':
    case 'pierde':
    case 'duplica':
      return conMensaje(estado, accion);
    case 'vence':
      return alguienEspera(estado) ? vencer(estado) : nada(estado, 'Nadie está esperando una respuesta.');
    case 'enciende':
    case 'apaga': {
      const { servicio } = accion;
      const encendido = accion.tipo === 'enciende';
      if (estado.servicios[servicio].encendido === encendido) {
        return nada(estado, `Ese servicio ya está ${encendido ? 'encendido' : 'apagado'}.`);
      }
      return {
        estado: cambiarServicio(estado, servicio, { encendido }),
        sucesos: [{ tipo: encendido ? 'se-enciende' : 'se-apaga', servicio }],
      };
    }
  }
}
