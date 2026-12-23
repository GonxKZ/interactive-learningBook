/**
 * Lo que se puede señalar mientras la compra está en marcha. Lo que cree el coordinador y lo que ha pasado
 * de verdad en cada servicio son piezas distintas: casi todos los problemas salen de que no coincidan.
 */
import type { IdPieza } from '../../../../compartido/identificadores.ts';
import type { PiezaViva } from '../../../nucleo/motor.ts';
import { saldo } from './motor.ts';
import { PALABRAS, conMayuscula, euros, nombreDeMensaje } from './palabras.ts';
import type { EstadoDeCompra, Mensaje, Servicio } from './tipos.ts';
import { SERVICIOS } from './tipos.ts';

export const piezasDeCompra = ({ configuracion, enCamino }: EstadoDeCompra): readonly IdPieza[] => [
  'cliente',
  configuracion.reparto === 'orquestacion' ? 'coordinador' : 'avisos',
  ...SERVICIOS,
  ...enCamino.map(({ id }) => id),
];

function cliente({ fase }: EstadoDeCompra): PiezaViva {
  const valores = {
    'sin-empezar': 'todavía no ha comprado',
    adelante: 'espera',
    atras: 'espera',
    completa: 'ha comprado',
    anulada: 'se queda sin comprar',
  };
  return {
    id: 'cliente',
    padre: null,
    nombre: 'Cliente',
    valor: valores[fase],
    explicacion:
      'Ha pulsado «comprar» una vez y quiere una sola cosa: que le llegue el artículo y le cobren una vez, o que no le cobren nada.',
    partes: ['cliente/cuenta'],
    relaciones: [],
  };
}

function cuenta(estado: EstadoDeCompra): PiezaViva {
  const { hechas, compensadas } = estado.servicios.pagos;
  const { precio } = estado.configuracion;
  return {
    id: 'cliente/cuenta',
    padre: 'cliente',
    nombre: 'Cuenta del cliente',
    valor: hechas + compensadas === 0 ? 'sin movimientos' : euros(-saldo(estado, 'pagos') * precio),
    explicacion:
      hechas > 0 && hechas === compensadas
        ? 'Suma cero, pero el cobro y la devolución siguen ahí: compensar no es lo mismo que no haberlo hecho.'
        : 'Lo que ve el cliente en su banco. Aquí se nota si le cobran de más.',
    cifras: [
      { nombre: 'Cobros', valor: `${hechas}`, categoria: 'ilustracion' },
      { nombre: 'Devoluciones', valor: `${compensadas}`, categoria: 'ilustracion' },
    ],
    partes: [],
    relaciones: [],
  };
}

const idDeLoQueSabe = (servicio: Servicio): IdPieza => `coordinador/${servicio}`;

function coordinador(estado: EstadoDeCompra): PiezaViva {
  const { fase, paso, pedidas } = estado;
  const { aCorto, deCorto } = PALABRAS[SERVICIOS[paso] ?? 'pedidos'];
  const intento = pedidas > 1 ? `, intento ${pedidas}` : '';
  const valores = {
    'sin-empezar': 'sin nada que hacer',
    adelante: `espera ${aCorto}${intento}`,
    atras: `anula lo ${deCorto}${intento}`,
    completa: 'compra completa',
    anulada: 'compra anulada',
  };
  return {
    id: 'coordinador',
    padre: null,
    nombre: 'Coordinador',
    valor: valores[fase],
    explicacion:
      'Lleva la cuenta de por dónde va la compra y decide el paso siguiente. Solo sabe lo que le contestan: si una respuesta se pierde, no distingue «no se ha hecho» de «se ha hecho y no me he enterado».',
    partes: SERVICIOS.map(idDeLoQueSabe),
    relaciones: [],
    cita: { recurso: '16_pap_1987_garcia_molina_salem_sagas_sigmod', lugar: '§4, p. 5' },
  };
}

/** Lo que sabe el coordinador de un servicio. No sale de los datos del servicio, sino de lo que le han dicho. */
function creencia({ fase, paso, copias }: EstadoDeCompra, servicio: Servicio): string {
  const lugar = SERVICIOS.indexOf(servicio);
  const loPidio = (copias[`haz-${servicio}`] ?? 0) > 0;
  const loAnulo = (copias[`deshaz-${servicio}`] ?? 0) > 0;
  if (!loPidio) return 'sin pedir';
  if (loAnulo) return fase === 'atras' && lugar === paso ? 'espera a que lo anule' : 'anulado';
  if (fase === 'adelante' && lugar === paso) return 'espera respuesta';
  return fase === 'anulada' || (fase === 'atras' && lugar > paso) ? 'no pudo' : 'hecho';
}

function loQueSabe(estado: EstadoDeCompra, servicio: Servicio): PiezaViva {
  const { deCorto, aCorto } = PALABRAS[servicio];
  return {
    id: idDeLoQueSabe(servicio),
    padre: 'coordinador',
    nombre: `Lo que sabe ${deCorto}`,
    valor: creencia(estado, servicio),
    explicacion: `Lo que el coordinador tiene apuntado. Puede no coincidir con los datos ${deCorto}, que es donde está lo que ha pasado.`,
    partes: [],
    relaciones: [
      {
        tipo: 'describe',
        hacia: servicio,
        explicacion: `Es la última noticia que tiene ${deCorto}, o lo último que pidió ${aCorto}.`,
      },
    ],
  };
}

const RECUERDOS = {
  nada: 'sin apuntar',
  hecha: 'hecha',
  rechazada: 'no se pudo',
  anulada: 'anulada',
} as const;

function clave(estado: EstadoDeCompra, servicio: Servicio): PiezaViva {
  return {
    id: `${servicio}/clave`,
    padre: servicio,
    nombre: `Clave de la compra ${PALABRAS[servicio].deCorto}`,
    ingles: 'idempotency key',
    valor: RECUERDOS[estado.servicios[servicio].recuerdo],
    explicacion:
      'Todas las copias de una petición llevan la misma clave. El servicio la busca antes de hacer nada, y si ya está apuntada contesta lo mismo que la primera vez.',
    partes: [],
    relaciones: [
      {
        tipo: 'protege',
        hacia: servicio,
        explicacion: 'Impide que haga dos veces lo que le pidan dos veces.',
      },
    ],
    cita: {
      recurso: '16_gui_2020_aws_builders_library_making_retries_safe_idempotent_apis',
      lugar: 'p. 4',
    },
  };
}

type ClaseDeApunte = 'hecho' | 'anulado';

function apunte(estado: EstadoDeCompra, servicio: Servicio, clase: ClaseDeApunte, vez: number): PiezaViva {
  const { apunteHecho, apunteCompensado, deCorto } = PALABRAS[servicio];
  const nombre = (clase === 'hecho' ? apunteHecho : apunteCompensado)(euros(estado.configuracion.precio));
  return {
    id: `${servicio}/${clase}-${vez}`,
    padre: servicio,
    nombre: vez === 1 ? nombre : `${nombre}, por ${vez}.ª vez`,
    valor: clase === 'hecho' ? 'apuntado' : 'apuntado después',
    explicacion:
      clase === 'hecho'
        ? `Está escrito en los datos ${deCorto} desde que se hizo, y cualquiera que los mire lo ve, aunque la compra todavía no haya acabado.`
        : 'Es un apunte nuevo. No borra el anterior: lo compensa.',
    partes: [],
    relaciones: [],
  };
}

function resumen({ encendido, hechas, compensadas }: EstadoDeCompra['servicios'][Servicio]): string {
  if (!encendido) return 'apagado';
  if (compensadas > hechas) return 'anulado sin haberlo hecho';
  if (hechas === compensadas) return hechas === 0 ? 'sin nada hecho' : 'hecho y anulado';
  const veces = hechas === 1 ? 'hecho' : `hecho ${hechas} veces`;
  return compensadas === 0 ? veces : `${veces} y anulado ${compensadas === 1 ? 'una' : compensadas}`;
}

function servicioEntero(estado: EstadoDeCompra, id: Servicio): PiezaViva {
  const { hechas, compensadas } = estado.servicios[id];
  const { nombre, tarea } = PALABRAS[id];
  const veces = (clase: ClaseDeApunte, cuantas: number): readonly IdPieza[] =>
    Array.from({ length: cuantas }, (_, i) => `${id}/${clase}-${i + 1}`);
  return {
    id,
    padre: null,
    // Sin el artículo: «El almacén» se queda en «Almacén».
    nombre: conMayuscula(nombre.slice(3)),
    valor: resumen(estado.servicios[id]),
    explicacion: `${tarea} Tiene sus propios datos, y nadie más puede leerlos ni cambiarlos.`,
    partes: [
      ...veces('hecho', hechas),
      ...veces('anulado', compensadas),
      ...(estado.configuracion.claves ? [`${id}/clave`] : []),
    ],
    relaciones: [],
  };
}

function avisos({ guardados }: EstadoDeCompra): PiezaViva {
  return {
    id: 'avisos',
    padre: null,
    nombre: 'Cola de avisos',
    valor: guardados.length === 0 ? 'vacía' : `${guardados.length} por repetir`,
    explicacion:
      'Lleva los avisos de un servicio a otro. Guarda cada uno hasta saber que ha llegado, y si no lo sabe, lo manda otra vez.',
    partes: guardados.map(({ id }) => id),
    relaciones: [],
  };
}

function mensajeEnCamino(estado: EstadoDeCompra, mensaje: Mensaje, guardado: boolean): PiezaViva {
  const { id, clase, servicio } = mensaje;
  const pide = clase === 'haz' || clase === 'deshaz';
  const nombre = conMayuscula(nombreDeMensaje(mensaje));
  const comun = { id, nombre, partes: [] };
  if (guardado) {
    return {
      ...comun,
      padre: 'avisos',
      valor: 'perdido, pendiente de repetir',
      explicacion: 'Se perdió por el camino, y la cola guarda una copia.',
      relaciones: [],
    };
  }
  if (!pide) {
    return {
      ...comun,
      padre: null,
      valor: 'va hacia el coordinador',
      explicacion: 'El coordinador se entera cuando le llega, no cuando el servicio lo manda.',
      relaciones: [{ tipo: 'apunta', hacia: 'coordinador', explicacion: 'Es a quien va dirigido.' }],
    };
  }
  return estado.servicios[servicio].encendido
    ? {
        ...comun,
        padre: null,
        valor: `va ${PALABRAS[servicio].aCorto}`,
        explicacion: 'Está en la red. Puede llegar, perderse o llegar dos veces.',
        relaciones: [{ tipo: 'apunta', hacia: servicio, explicacion: 'Es quien tiene que atenderlo.' }],
      }
    : {
        ...comun,
        padre: null,
        valor: 'nadie lo recibe',
        explicacion: 'El servicio al que va está apagado. No puede llegar hasta que vuelva.',
        relaciones: [{ tipo: 'espera', hacia: servicio, explicacion: 'No puede llegar hasta que vuelva.' }],
      };
}

export function examinarCompra(estado: EstadoDeCompra, id: IdPieza): PiezaViva | null {
  const { configuracion, enCamino, guardados } = estado;
  const dirigida = configuracion.reparto === 'orquestacion';
  if (id === 'cliente') return cliente(estado);
  if (id === 'cliente/cuenta') return cuenta(estado);
  if (id === 'coordinador') return dirigida ? coordinador(estado) : null;
  if (id === 'avisos') return dirigida ? null : avisos(estado);
  const enVuelo = enCamino.find((mensaje) => mensaje.id === id);
  if (enVuelo !== undefined) return mensajeEnCamino(estado, enVuelo, false);
  const enLaCola = guardados.find((mensaje) => mensaje.id === id);
  if (enLaCola !== undefined) return mensajeEnCamino(estado, enLaCola, true);

  const loSabe = SERVICIOS.find((uno) => idDeLoQueSabe(uno) === id);
  if (loSabe !== undefined) return dirigida ? loQueSabe(estado, loSabe) : null;
  const servicio = SERVICIOS.find((uno) => id === uno || id.startsWith(`${uno}/`));
  if (servicio === undefined) return null;
  const entero = servicioEntero(estado, servicio);
  if (id === servicio) return entero;
  if (!entero.partes.includes(id)) return null;
  const [clase, vez] = id.slice(servicio.length + 1).split('-');
  if (clase === 'clave') return clave(estado, servicio);
  return apunte(estado, servicio, clase === 'hecho' ? 'hecho' : 'anulado', Number(vez));
}
