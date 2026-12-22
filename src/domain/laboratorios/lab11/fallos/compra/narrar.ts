/** Lo que cuenta la compra: qué puede pasar ahora y qué acaba de pasar. */
import type { Narracion } from '../../../nucleo/motor.ts';
import { PALABRAS, conMayuscula, euros, leerMensaje, nombreDeMensaje } from './palabras.ts';
import type { AccionDeCompra, Mensaje, Servicio, SucesoDeCompra } from './tipos.ts';

const elMensaje = (id: string): string => {
  const mensaje = leerMensaje(id);
  return mensaje === null ? 'un mensaje que no existe' : `la ${nombreDeMensaje(mensaje)}`;
};

export function describirCompra(accion: AccionDeCompra): string {
  switch (accion.tipo) {
    case 'compra':
      return 'El cliente pulsa «comprar»';
    case 'entrega':
      return `Llega ${elMensaje(accion.mensaje)}`;
    case 'pierde':
      return `Se pierde ${elMensaje(accion.mensaje)}`;
    case 'duplica':
      return `La red repite ${elMensaje(accion.mensaje)}`;
    case 'vence':
      return 'Se acaba el plazo sin respuesta';
    case 'enciende':
      return `Vuelve ${enMinuscula(accion.servicio)}`;
    case 'apaga':
      return `Se apaga ${enMinuscula(accion.servicio)}`;
  }
}

function enMinuscula(servicio: Servicio): string {
  const { nombre } = PALABRAS[servicio];
  return nombre.charAt(0).toLowerCase() + nombre.slice(1);
}

const pide = ({ clase, servicio }: Mensaje): string =>
  clase === 'deshaz' ? PALABRAS[servicio].queCompense : PALABRAS[servicio].queHaga;

const esRepetida = ({ id }: Mensaje): boolean => !id.endsWith('-1');

function contarCobro({ servicio, vez, precio }: Extract<SucesoDeCompra, { tipo: 'hace' }>): string {
  const { nombre, hace } = PALABRAS[servicio];
  const hecho = `${nombre} ${hace(euros(precio))}`;
  if (vez === 1) return `${hecho}.`;
  return servicio === 'pagos'
    ? `${hecho} otra vez: ya son ${vez} cobros de la misma compra.`
    : `${hecho} otra vez: ya van ${vez} para la misma compra.`;
}

function contarCompensacion(suceso: Extract<SucesoDeCompra, { tipo: 'compensa' }>): string {
  const { servicio, precio, deMas } = suceso;
  const { nombre, compensa } = PALABRAS[servicio];
  if (servicio === 'pagos') {
    return deMas
      ? `${nombre} devuelve ${euros(precio)} que no había cobrado: sin la clave no tiene forma de saberlo.`
      : `${nombre} ${compensa(euros(precio))}. El cobro no se borra: se apunta una devolución a su lado.`;
  }
  return deMas
    ? `${nombre} ${compensa(euros(precio))}, aunque no lo había hecho: sin la clave no tiene forma de saberlo.`
    : `${nombre} ${compensa(euros(precio))}.`;
}

function contarRepeticion(suceso: Extract<SucesoDeCompra, { tipo: 'ya-lo-sabia' }>): string {
  const { servicio, recuerdo, pedian } = suceso;
  const { nombre, noRepite } = PALABRAS[servicio];
  if (pedian === 'deshaz') {
    return recuerdo === 'anulada'
      ? `${nombre} mira la clave y ve que ya lo había anulado. No hace nada más.`
      : `${nombre} mira la clave y ve que no llegó a hacerlo. No hay nada que anular.`;
  }
  switch (recuerdo) {
    case 'hecha':
      return `${nombre} mira la clave de la compra: ya la había atendido, así que ${noRepite}.`;
    case 'anulada':
      return `La petición llega tarde. ${nombre} mira la clave, ve que la compra está anulada y no hace nada.`;
    case 'rechazada':
      return `${nombre} mira la clave y repite lo que dijo: que no puede.`;
  }
}

function contarPerdida(suceso: Extract<SucesoDeCompra, { tipo: 'se-pierde' }>): string {
  const { mensaje, reparto, leFalta } = suceso;
  const perdido = `Se pierde la ${nombreDeMensaje(mensaje)}`;
  if (reparto === 'coreografia')
    return `${perdido}. La cola de avisos guarda una copia y la volverá a mandar.`;
  const esPeticion = mensaje.clase === 'haz' || mensaje.clase === 'deshaz';
  if (leFalta === 'nada') {
    return `${perdido}. El coordinador ya no ${esPeticion ? 'espera su respuesta' : 'la esperaba'}, así que para él no cambia nada.`;
  }
  if (leFalta === 'queda-otro') {
    return `${perdido}. Aún hay otro mensaje en camino que puede traerle la respuesta al coordinador.`;
  }
  switch (mensaje.clase) {
    case 'haz':
    case 'deshaz':
      return `${perdido}. El coordinador no se entera: solo notará que no le contestan.`;
    case 'hecho':
    case 'deshecho':
      return `${perdido}. Lo que pidió el coordinador está hecho, pero él no lo sabe.`;
    case 'no-puedo':
      return `${perdido}. El coordinador sigue esperando y no sabe que le han dicho que no.`;
  }
}

function contarPlazo(suceso: Extract<SucesoDeCompra, { tipo: 'vence-el-plazo' }>): string {
  const { servicio, pedidas, seRinde, anulaba, reparto } = suceso;
  const { nombre, al } = PALABRAS[servicio];
  if (reparto === 'coreografia') {
    return `La cola de avisos no tiene constancia de que el suyo llegara ${al}, así que lo manda otra vez.`;
  }
  const enMitad = nombre.charAt(0).toLowerCase() + nombre.slice(1);
  const plazo = `Se acaba el plazo y ${enMitad} no ha contestado.`;
  if (seRinde) {
    const veces = pedidas === 1 ? 'una vez' : `${pedidas} veces`;
    return `${plazo} El coordinador ya lo ha pedido ${veces} y se rinde.`;
  }
  return anulaba
    ? `${plazo} Una anulación no se puede dejar a medias, así que hay que insistir.`
    : `${plazo} No hay forma de saber si lo hizo.`;
}

const contarFinal = ({ fase, reparto }: Extract<SucesoDeCompra, { tipo: 'termina' }>): string => {
  const como = fase === 'completa' ? 'completa' : 'anulada';
  return reparto === 'coreografia'
    ? `Era el último aviso: la compra queda ${como}.`
    : `El coordinador da la compra por ${como}.`;
};

export function narrarCompra(suceso: SucesoDeCompra): Narracion {
  switch (suceso.tipo) {
    case 'compra': {
      const { mensaje, reparto } = suceso;
      const { al, queHaga } = PALABRAS[mensaje.servicio];
      return reparto === 'orquestacion'
        ? {
            texto: `El cliente pulsa «comprar». El coordinador pide ${al} ${queHaga}.`,
            piezas: ['cliente', 'coordinador', `coordinador/${mensaje.servicio}`, mensaje.id],
          }
        : {
            texto: `El cliente pulsa «comprar». Nadie dirige la compra: sale un aviso ${al} para ${queHaga}.`,
            piezas: ['cliente', mensaje.id],
          };
    }
    case 'hace': {
      const { servicio, vez } = suceso;
      const suyas = [servicio, `${servicio}/hecho-${vez}`];
      return {
        texto: contarCobro(suceso),
        piezas: servicio === 'pagos' ? [...suyas, 'cliente/cuenta'] : suyas,
      };
    }
    case 'compensa': {
      const { servicio, vez } = suceso;
      const suyas = [servicio, `${servicio}/anulado-${vez}`];
      return {
        texto: contarCompensacion(suceso),
        piezas: servicio === 'pagos' ? [...suyas, 'cliente/cuenta'] : suyas,
      };
    }
    case 'rechaza': {
      const { nombre, porQueNo } = PALABRAS[suceso.servicio];
      return { texto: `${nombre} ${porQueNo}.` };
    }
    case 'ya-lo-sabia':
      return { texto: contarRepeticion(suceso) };
    case 'nada-que-compensar': {
      const { servicio, loApunta } = suceso;
      const { nombre } = PALABRAS[servicio];
      return loApunta
        ? {
            texto: `${nombre} no tiene nada que anular, porque la petición no le ha llegado. Apunta que la compra está anulada, por si llega después.`,
            piezas: [`${servicio}/clave`],
          }
        : {
            texto: `${nombre} no tiene nada que anular, porque la petición no le ha llegado. No lo apunta en ningún sitio.`,
          };
    }
    case 'sale': {
      const { mensaje, reparto } = suceso;
      const { al } = PALABRAS[mensaje.servicio];
      return {
        texto:
          reparto === 'orquestacion'
            ? `El coordinador pide ${esRepetida(mensaje) ? 'otra vez ' : ''}${al} ${pide(mensaje)}.`
            : `Sale un aviso ${al} para ${pide(mensaje)}.`,
        piezas: [mensaje.id],
      };
    }
    case 'responde': {
      const { id, clase } = suceso.mensaje;
      const dice = clase === 'hecho' ? 'hecho' : clase === 'deshecho' ? 'anulado' : 'no puedo';
      return { texto: `Contesta al coordinador: «${dice}».`, piezas: [id] };
    }
    case 'se-entera': {
      const { mensaje } = suceso;
      return {
        texto: `Al coordinador le llega la ${nombreDeMensaje(mensaje)}.`,
        piezas: [mensaje.id, 'coordinador', `coordinador/${mensaje.servicio}`],
      };
    }
    case 'llega-tarde': {
      const { mensaje } = suceso;
      return {
        texto: `Llega la ${nombreDeMensaje(mensaje)}, pero el coordinador ya no la esperaba.`,
        piezas: [mensaje.id],
      };
    }
    case 'se-pierde':
      return { texto: contarPerdida(suceso), piezas: [suceso.mensaje.id] };
    case 'se-duplica':
      return {
        texto: `La red repite la ${nombreDeMensaje(suceso.mensaje)}. Ahora hay dos iguales en camino.`,
        piezas: [suceso.copia.id],
      };
    case 'vence-el-plazo':
      return {
        texto: contarPlazo(suceso),
        ...(suceso.reparto === 'orquestacion' ? { piezas: ['coordinador'] } : {}),
      };
    case 'da-la-vuelta':
      return {
        texto: 'La compra no puede seguir: toca anular lo que ya esté hecho, empezando por lo último.',
      };
    case 'termina':
      return {
        texto: contarFinal(suceso),
        piezas: suceso.reparto === 'orquestacion' ? ['cliente', 'coordinador'] : ['cliente'],
      };
    case 'se-enciende':
      return { texto: `${PALABRAS[suceso.servicio].nombre} vuelve a funcionar.`, piezas: [suceso.servicio] };
    case 'se-apaga':
      return {
        texto: `${PALABRAS[suceso.servicio].nombre} se apaga. Los mensajes que vayan hacia él se quedan esperando.`,
        piezas: [suceso.servicio],
      };
    case 'no-procede':
      return { texto: conMayuscula(suceso.porque) };
  }
}
