/** Cada suceso de una compra con la frase que lo cuenta y las piezas que señala. */
import { describe, expect, it } from 'vitest';
import { describirCompra, narrarCompra } from './narrar.ts';
import { euros, leerMensaje, nombreDeMensaje } from './palabras.ts';
import type { AccionDeCompra, ClaseDeMensaje, Mensaje, Servicio, SucesoDeCompra } from './tipos.ts';

const mensaje = (clase: ClaseDeMensaje, servicio: Servicio, numero = 1): Mensaje => ({
  id: `${clase}-${servicio}-${numero}`,
  clase,
  servicio,
});
const copia = (de: Mensaje, numero = 1): Mensaje => ({ ...de, id: `${de.id}-copia-${numero}` });
const seLePierde = { reparto: 'orquestacion', leFalta: 'la-respuesta' } as const;
const dirigida = { reparto: 'orquestacion' } as const;
const suelta = { reparto: 'coreografia' } as const;

const CASOS: readonly (readonly [SucesoDeCompra, string, readonly string[] | undefined])[] = [
  [
    { tipo: 'compra', mensaje: mensaje('haz', 'pedidos'), ...dirigida },
    'El cliente pulsa «comprar». El coordinador pide al servicio de pedidos que abra el pedido.',
    ['cliente', 'coordinador', 'coordinador/pedidos', 'haz-pedidos-1'],
  ],
  [
    { tipo: 'compra', mensaje: mensaje('haz', 'pedidos'), ...suelta },
    'El cliente pulsa «comprar». Nadie dirige la compra: sale un aviso al servicio de pedidos para que abra el pedido.',
    ['cliente', 'haz-pedidos-1'],
  ],
  [
    { tipo: 'hace', servicio: 'pedidos', vez: 1, precio: 40 },
    'El servicio de pedidos abre el pedido.',
    ['pedidos', 'pedidos/hecho-1'],
  ],
  [
    { tipo: 'hace', servicio: 'almacen', vez: 3, precio: 40 },
    'El almacén aparta el artículo otra vez: ya van 3 para la misma compra.',
    ['almacen', 'almacen/hecho-3'],
  ],
  [
    { tipo: 'hace', servicio: 'pagos', vez: 1, precio: 25 },
    'El servicio de pagos cobra 25 €.',
    ['pagos', 'pagos/hecho-1', 'cliente/cuenta'],
  ],
  [
    { tipo: 'hace', servicio: 'pagos', vez: 2, precio: 40 },
    'El servicio de pagos cobra 40 € otra vez: ya son 2 cobros de la misma compra.',
    ['pagos', 'pagos/hecho-2', 'cliente/cuenta'],
  ],
  [
    { tipo: 'hace', servicio: 'envios', vez: 1, precio: 40 },
    'El servicio de envíos prepara el paquete.',
    ['envios', 'envios/hecho-1'],
  ],
  [
    { tipo: 'compensa', servicio: 'pedidos', vez: 1, precio: 40, deMas: false },
    'El servicio de pedidos anula el pedido.',
    ['pedidos', 'pedidos/anulado-1'],
  ],
  [
    { tipo: 'compensa', servicio: 'almacen', vez: 1, precio: 40, deMas: true },
    'El almacén devuelve el artículo a la estantería, aunque no lo había hecho: sin la clave no tiene forma de saberlo.',
    ['almacen', 'almacen/anulado-1'],
  ],
  [
    { tipo: 'compensa', servicio: 'pagos', vez: 1, precio: 40, deMas: false },
    'El servicio de pagos devuelve 40 €. El cobro no se borra: se apunta una devolución a su lado.',
    ['pagos', 'pagos/anulado-1', 'cliente/cuenta'],
  ],
  [
    { tipo: 'compensa', servicio: 'pagos', vez: 2, precio: 40, deMas: true },
    'El servicio de pagos devuelve 40 € que no había cobrado: sin la clave no tiene forma de saberlo.',
    ['pagos', 'pagos/anulado-2', 'cliente/cuenta'],
  ],
  [
    { tipo: 'compensa', servicio: 'envios', vez: 1, precio: 40, deMas: false },
    'El servicio de envíos deshace el paquete.',
    ['envios', 'envios/anulado-1'],
  ],
  [{ tipo: 'rechaza', servicio: 'pedidos' }, 'El servicio de pedidos no puede abrir el pedido.', undefined],
  [{ tipo: 'rechaza', servicio: 'almacen' }, 'El almacén no tiene el artículo.', undefined],
  [
    { tipo: 'rechaza', servicio: 'pagos' },
    'El servicio de pagos no puede cobrar, porque la tarjeta no tiene saldo.',
    undefined,
  ],
  [{ tipo: 'rechaza', servicio: 'envios' }, 'El servicio de envíos no reparte en esa dirección.', undefined],
  [
    { tipo: 'ya-lo-sabia', servicio: 'pedidos', recuerdo: 'hecha', pedian: 'haz' },
    'El servicio de pedidos mira la clave de la compra: ya la había atendido, así que no abre otro pedido.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'almacen', recuerdo: 'hecha', pedian: 'haz' },
    'El almacén mira la clave de la compra: ya la había atendido, así que no aparta otro artículo.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'pagos', recuerdo: 'hecha', pedian: 'haz' },
    'El servicio de pagos mira la clave de la compra: ya la había atendido, así que no cobra otra vez.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'envios', recuerdo: 'hecha', pedian: 'haz' },
    'El servicio de envíos mira la clave de la compra: ya la había atendido, así que no prepara otro paquete.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'pagos', recuerdo: 'anulada', pedian: 'haz' },
    'La petición llega tarde. El servicio de pagos mira la clave, ve que la compra está anulada y no hace nada.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'almacen', recuerdo: 'rechazada', pedian: 'haz' },
    'El almacén mira la clave y repite lo que dijo: que no puede.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'almacen', recuerdo: 'anulada', pedian: 'deshaz' },
    'El almacén mira la clave y ve que ya lo había anulado. No hace nada más.',
    undefined,
  ],
  [
    { tipo: 'ya-lo-sabia', servicio: 'pagos', recuerdo: 'rechazada', pedian: 'deshaz' },
    'El servicio de pagos mira la clave y ve que no llegó a hacerlo. No hay nada que anular.',
    undefined,
  ],
  [
    { tipo: 'nada-que-compensar', servicio: 'pagos', loApunta: true },
    'El servicio de pagos no tiene nada que anular, porque la petición no le ha llegado. Apunta que la compra está anulada, por si llega después.',
    ['pagos/clave'],
  ],
  [
    { tipo: 'nada-que-compensar', servicio: 'almacen', loApunta: false },
    'El almacén no tiene nada que anular, porque la petición no le ha llegado. No lo apunta en ningún sitio.',
    undefined,
  ],
  [
    { tipo: 'sale', mensaje: mensaje('haz', 'almacen'), ...dirigida },
    'El coordinador pide al almacén que aparte el artículo.',
    ['haz-almacen-1'],
  ],
  [
    { tipo: 'sale', mensaje: mensaje('haz', 'envios', 2), ...dirigida },
    'El coordinador pide otra vez al servicio de envíos que prepare el paquete.',
    ['haz-envios-2'],
  ],
  [
    { tipo: 'sale', mensaje: mensaje('deshaz', 'pedidos'), ...dirigida },
    'El coordinador pide al servicio de pedidos que anule el pedido.',
    ['deshaz-pedidos-1'],
  ],
  [
    { tipo: 'sale', mensaje: mensaje('deshaz', 'envios'), ...dirigida },
    'El coordinador pide al servicio de envíos que deshaga el paquete.',
    ['deshaz-envios-1'],
  ],
  [
    { tipo: 'sale', mensaje: mensaje('haz', 'pagos'), ...suelta },
    'Sale un aviso al servicio de pagos para que cobre la compra.',
    ['haz-pagos-1'],
  ],
  [
    { tipo: 'sale', mensaje: mensaje('deshaz', 'pagos'), ...suelta },
    'Sale un aviso al servicio de pagos para que devuelva el dinero.',
    ['deshaz-pagos-1'],
  ],
  [
    { tipo: 'responde', mensaje: mensaje('hecho', 'pagos') },
    'Contesta al coordinador: «hecho».',
    ['hecho-pagos-1'],
  ],
  [
    { tipo: 'responde', mensaje: mensaje('no-puedo', 'pagos') },
    'Contesta al coordinador: «no puedo».',
    ['no-puedo-pagos-1'],
  ],
  [
    { tipo: 'responde', mensaje: mensaje('deshecho', 'pagos') },
    'Contesta al coordinador: «anulado».',
    ['deshecho-pagos-1'],
  ],
  [
    { tipo: 'se-entera', mensaje: mensaje('no-puedo', 'envios') },
    'Al coordinador le llega la respuesta de envíos: «no puedo».',
    ['no-puedo-envios-1', 'coordinador', 'coordinador/envios'],
  ],
  [
    { tipo: 'llega-tarde', mensaje: mensaje('hecho', 'pagos', 2) },
    'Llega la 2.ª respuesta de pagos: «hecho», pero el coordinador ya no la esperaba.',
    ['hecho-pagos-2'],
  ],
  [
    { tipo: 'se-pierde', mensaje: copia(mensaje('hecho', 'pedidos')), ...dirigida, leFalta: 'nada' },
    'Se pierde la copia de la respuesta de pedidos: «hecho». El coordinador ya no la esperaba, así que para él no cambia nada.',
    ['hecho-pedidos-1-copia-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: copia(mensaje('haz', 'pedidos')), ...dirigida, leFalta: 'nada' },
    'Se pierde la copia de la petición a pedidos. El coordinador ya no espera su respuesta, así que para él no cambia nada.',
    ['haz-pedidos-1-copia-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('deshaz', 'pagos'), ...dirigida, leFalta: 'nada' },
    'Se pierde la anulación a pagos. El coordinador ya no espera su respuesta, así que para él no cambia nada.',
    ['deshaz-pagos-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('haz', 'pagos'), ...dirigida, leFalta: 'queda-otro' },
    'Se pierde la petición a pagos. Aún hay otro mensaje en camino que puede traerle la respuesta al coordinador.',
    ['haz-pagos-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('haz', 'pagos'), ...seLePierde },
    'Se pierde la petición a pagos. El coordinador no se entera: solo notará que no le contestan.',
    ['haz-pagos-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('deshaz', 'almacen'), ...seLePierde },
    'Se pierde la anulación al almacén. El coordinador no se entera: solo notará que no le contestan.',
    ['deshaz-almacen-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('deshecho', 'pagos'), ...seLePierde },
    'Se pierde la respuesta de pagos: «anulado». Lo que pidió el coordinador está hecho, pero él no lo sabe.',
    ['deshecho-pagos-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('no-puedo', 'almacen'), ...seLePierde },
    'Se pierde la respuesta del almacén: «no puedo». El coordinador sigue esperando y no sabe que le han dicho que no.',
    ['no-puedo-almacen-1'],
  ],
  [
    { tipo: 'se-pierde', mensaje: mensaje('haz', 'envios'), ...suelta, leFalta: 'la-respuesta' },
    'Se pierde la petición a envíos. La cola de avisos guarda una copia y la volverá a mandar.',
    ['haz-envios-1'],
  ],
  [
    { tipo: 'se-duplica', mensaje: mensaje('haz', 'pagos'), copia: copia(mensaje('haz', 'pagos')) },
    'La red repite la petición a pagos. Ahora hay dos iguales en camino.',
    ['haz-pagos-1-copia-1'],
  ],
  [
    { tipo: 'vence-el-plazo', servicio: 'almacen', pedidas: 1, seRinde: false, anulaba: false, ...dirigida },
    'Se acaba el plazo y el almacén no ha contestado. No hay forma de saber si lo hizo.',
    ['coordinador'],
  ],
  [
    { tipo: 'vence-el-plazo', servicio: 'pagos', pedidas: 1, seRinde: false, anulaba: true, ...dirigida },
    'Se acaba el plazo y el servicio de pagos no ha contestado. Una anulación no se puede dejar a medias, así que hay que insistir.',
    ['coordinador'],
  ],
  [
    { tipo: 'vence-el-plazo', servicio: 'pagos', pedidas: 1, seRinde: true, anulaba: false, ...dirigida },
    'Se acaba el plazo y el servicio de pagos no ha contestado. El coordinador ya lo ha pedido una vez y se rinde.',
    ['coordinador'],
  ],
  [
    { tipo: 'vence-el-plazo', servicio: 'pagos', pedidas: 3, seRinde: true, anulaba: false, ...dirigida },
    'Se acaba el plazo y el servicio de pagos no ha contestado. El coordinador ya lo ha pedido 3 veces y se rinde.',
    ['coordinador'],
  ],
  [
    { tipo: 'vence-el-plazo', servicio: 'almacen', pedidas: 1, seRinde: false, anulaba: false, ...suelta },
    'La cola de avisos no tiene constancia de que el suyo llegara al almacén, así que lo manda otra vez.',
    undefined,
  ],
  [
    { tipo: 'da-la-vuelta', servicio: 'pagos' },
    'La compra no puede seguir: toca anular lo que ya esté hecho, empezando por lo último.',
    undefined,
  ],
  [
    { tipo: 'termina', fase: 'completa', ...dirigida },
    'El coordinador da la compra por completa.',
    ['cliente', 'coordinador'],
  ],
  [
    { tipo: 'termina', fase: 'anulada', ...suelta },
    'Era el último aviso: la compra queda anulada.',
    ['cliente'],
  ],
  [{ tipo: 'se-enciende', servicio: 'almacen' }, 'El almacén vuelve a funcionar.', ['almacen']],
  [
    { tipo: 'se-apaga', servicio: 'pagos' },
    'El servicio de pagos se apaga. Los mensajes que vayan hacia él se quedan esperando.',
    ['pagos'],
  ],
  [
    { tipo: 'no-procede', porque: 'Nadie está esperando una respuesta.' },
    'Nadie está esperando una respuesta.',
    undefined,
  ],
];

describe('la narración de cada suceso', () => {
  it.each(CASOS)('%j', (suceso, texto, piezas) => {
    expect(narrarCompra(suceso)).toEqual(piezas === undefined ? { texto } : { texto, piezas });
  });
});

describe('la descripción de cada acción', () => {
  const ACCIONES: readonly (readonly [AccionDeCompra, string])[] = [
    [{ tipo: 'compra' }, 'El cliente pulsa «comprar»'],
    [{ tipo: 'entrega', mensaje: 'haz-almacen-1' }, 'Llega la petición al almacén'],
    [{ tipo: 'entrega', mensaje: 'deshecho-envios-12' }, 'Llega la 12.ª respuesta de envíos: «anulado»'],
    [{ tipo: 'pierde', mensaje: 'no-puedo-pedidos-1' }, 'Se pierde la respuesta de pedidos: «no puedo»'],
    [{ tipo: 'duplica', mensaje: 'deshaz-pagos-2' }, 'La red repite la 2.ª anulación a pagos'],
    [{ tipo: 'entrega', mensaje: 'haz-pagos-1-copia-1' }, 'Llega la copia de la petición a pagos'],
    [{ tipo: 'entrega', mensaje: 'haz-pagos-2-copia-3' }, 'Llega la 3.ª copia de la 2.ª petición a pagos'],
    [{ tipo: 'vence' }, 'Se acaba el plazo sin respuesta'],
    [{ tipo: 'enciende', servicio: 'envios' }, 'Vuelve el servicio de envíos'],
    [{ tipo: 'apaga', servicio: 'almacen' }, 'Se apaga el almacén'],
  ];
  it.each(ACCIONES)('%j', (accion, texto) => {
    expect(describirCompra(accion)).toBe(texto);
  });
});

describe('los nombres de los mensajes', () => {
  it('se leen de su identificador y vuelven a dar el mismo', () => {
    expect(leerMensaje('no-puedo-envios-3')).toEqual(mensaje('no-puedo', 'envios', 3));
    expect(nombreDeMensaje(mensaje('hecho', 'almacen'))).toBe('respuesta del almacén: «hecho»');
  });

  it.each([
    '',
    'haz',
    'haz-pagos',
    'haz-pagos-0',
    'haz-pagos-1x',
    'xhaz-pagos-1',
    'haz-otro-1',
    'pide-pagos-1',
  ])('«%s» no es ningún mensaje', (id) => {
    expect(leerMensaje(id)).toBeNull();
  });

  it('los euros negativos llevan el signo menos de verdad', () => {
    expect([euros(40), euros(0), euros(-80)]).toEqual(['40 €', '0 €', '−80 €']);
  });
});
