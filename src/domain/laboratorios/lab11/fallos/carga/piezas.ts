/**
 * Lo que se puede señalar en la tienda. El cliente que espera y el trabajo que ha encargado son piezas
 * distintas: cuando el cliente se cansa, su encargo sigue en la cola.
 */
import type { Cifra } from '../../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../../compartido/identificadores.ts';
import type { PiezaViva } from '../../../nucleo/motor.ts';
import { destinosEnUso } from './motor.ts';
import { CORTO, enCifras, enMilisegundos } from './narrar.ts';
import type { Clase, Destino, Encargo, EstadoDeCarga, Peticion } from './tipos.ts';
import { CLASES, DESTINO_DE } from './tipos.ts';

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

export function piezasDeCarga({ configuracion }: EstadoDeCarga): readonly IdPieza[] {
  return [
    'tienda',
    ...(configuracion.plomos === null ? [] : ['plomos']),
    ...destinosEnUso(configuracion),
    'cuentas',
    ...(configuracion.tramoMs === null ? [] : ['curva']),
  ];
}

const clasesEnUso = ({ configuracion }: EstadoDeCarga): readonly Clase[] =>
  CLASES.filter((clase) => configuracion.llegadas[clase] !== undefined);

const idDePeticion = ({ numero }: Peticion): IdPieza => `peticion-${numero}`;
const idDeEncargo = ({ numero, intento }: Encargo): IdPieza => `encargo-${numero}-${intento}`;

/** Dónde están los hilos de una clase: en su compartimento o en el montón de todos. */
const hilosDe = ({ configuracion }: EstadoDeCarga, clase: Clase): IdPieza =>
  configuracion.compartimentos === null ? 'tienda/hilos' : `tienda/${clase}s`;

const hayLimite = ({ configuracion }: EstadoDeCarga): boolean =>
  configuracion.hilos !== null || configuracion.compartimentos !== null;

const dondeEsta = (estado: EstadoDeCarga, { clase, fase }: Peticion): IdPieza =>
  fase === 'sin-hilo' ? 'tienda/espera' : hilosDe(estado, clase);

const lasQueEstanEn = (estado: EstadoDeCarga, sitio: IdPieza): readonly IdPieza[] =>
  estado.peticiones.filter((una) => dondeEsta(estado, una) === sitio).map(idDePeticion);

function tienda(estado: EstadoDeCarga): PiezaViva {
  const hilos = [...new Set(clasesEnUso(estado).map((clase) => hilosDe(estado, clase)))];
  return {
    id: 'tienda',
    padre: null,
    nombre: 'Tienda',
    valor: `${estado.peticiones.length} dentro`,
    explicacion:
      'Recibe a los clientes y llama a los servicios que hacen falta para contestarles. Mientras espera a un servicio, cada cliente ocupa un hilo.',
    partes: [...hilos, ...(hayLimite(estado) ? ['tienda/espera'] : [])],
    relaciones: [],
  };
}

function hilos(estado: EstadoDeCarga, id: IdPieza, clase: Clase | null): PiezaViva {
  const { configuracion } = estado;
  const hay = clase === null ? configuracion.hilos : (configuracion.compartimentos?.[clase] ?? null);
  const partes = lasQueEstanEn(estado, id);
  const destinos = clase === null ? destinosEnUso(configuracion) : [DESTINO_DE[clase]];
  return {
    id,
    padre: 'tienda',
    nombre: clase === null ? 'Hilos de la tienda' : `Hilos para ${clase}s`,
    valor: hay === null ? `${partes.length} ocupados` : `${partes.length} de ${hay} ocupados`,
    explicacion:
      clase === null
        ? 'Los comparten todas las peticiones. Un hilo que espera a un servicio no puede hacer otra cosa.'
        : `Solo sirven para ${clase}s. Si se acaban, las demás peticiones siguen teniendo los suyos.`,
    partes,
    relaciones: destinos.map((destino) => ({
      tipo: 'necesita',
      hacia: destino,
      explicacion: 'El hilo no se suelta hasta que contesta o se acaba el plazo.',
    })),
    ...(clase === null
      ? {}
      : { cita: { recurso: '16_gui_2026_microsoft_cloud_pattern_bulkhead', lugar: '§ Solution' } }),
  };
}

function espera(estado: EstadoDeCarga): PiezaViva {
  const partes = lasQueEstanEn(estado, 'tienda/espera');
  return {
    id: 'tienda/espera',
    padre: 'tienda',
    nombre: 'Clientes sin hilo',
    valor: partes.length === 0 ? 'nadie' : `${partes.length} esperando`,
    explicacion:
      'Han llegado cuando no quedaba ningún hilo que pudiera atenderlos. Entran por orden de llegada.',
    partes,
    relaciones: [],
  };
}

function peticion(estado: EstadoDeCarga, una: Peticion): PiezaViva {
  const { numero, clase, llego, intento, fase } = una;
  const destino = DESTINO_DE[clase];
  const suEncargo = estado.destinos[destino].encargos.find(
    (otro) => otro.numero === numero && otro.intento === intento,
  );
  const veces = intento > 1 ? `, intento ${intento}` : '';
  const valores = {
    'sin-hilo': 'espera un hilo',
    'espera-respuesta': `espera ${CORTO[destino].a}${veces}`,
    'entre-intentos': `volverá a llamar, intento ${intento + 1}`,
  };
  const lleva = `Llegó a los ${enMilisegundos(llego)} y lleva ${enMilisegundos(estado.ahora - llego)} esperando.`;
  return {
    id: idDePeticion(una),
    padre: dondeEsta(estado, una),
    nombre: `${clase === 'compra' ? 'Compra' : 'Consulta'} ${numero}`,
    valor: valores[fase],
    explicacion: `Un cliente que espera respuesta. ${lleva}`,
    partes: [],
    relaciones:
      fase === 'espera-respuesta'
        ? [
            suEncargo === undefined
              ? {
                  tipo: 'espera',
                  hacia: destino,
                  explicacion:
                    'El servicio no tiene su encargo, así que no va a contestar. La tienda no lo sabe.',
                }
              : {
                  tipo: 'espera',
                  hacia: idDeEncargo(suEncargo),
                  explicacion: 'Es el trabajo que ha encargado.',
                },
          ]
        : [],
  };
}

const quienEspera = (estado: EstadoDeCarga, { numero, intento }: Encargo): Peticion | undefined =>
  estado.peticiones.find(
    (una) => una.numero === numero && una.intento === intento && una.fase === 'espera-respuesta',
  );

function encargo(estado: EstadoDeCarga, destino: Destino, uno: Encargo): PiezaViva {
  const { numero, intento, clase, puesto } = uno;
  const cliente = quienEspera(estado, uno);
  const sitio = puesto === null ? 'en la cola' : 'en un puesto';
  const veces = intento > 1 ? `, intento ${intento}` : '';
  return {
    id: idDeEncargo(uno),
    padre: puesto === null ? `${destino}/cola` : `${destino}/puesto-${puesto}`,
    nombre: `Encargo de la ${clase} ${numero}${veces}`,
    valor: cliente === undefined ? `${sitio}, y ya no lo espera nadie` : sitio,
    explicacion:
      cliente === undefined
        ? 'La tienda dejó de esperarlo al acabarse el plazo, pero el servicio no lo sabe y lo hará igual.'
        : 'El trabajo que la tienda ha pedido para un cliente.',
    partes: [],
    relaciones:
      cliente === undefined
        ? []
        : [
            {
              tipo: 'alimenta',
              hacia: idDePeticion(cliente),
              explicacion: 'Cuando se acabe, su resultado es la respuesta.',
            },
          ],
  };
}

const PORCENTAJE = 100;

function destinoEntero(estado: EstadoDeCarga, id: Destino): PiezaViva {
  const { puestos } = estado.configuracion.destinos[id];
  const { llamadas, hechos, rechazadas, saltados, trabajo, trabajoTirado } = estado.trabajos[id];
  const valores = {
    bien: 'funciona',
    lento: `va ${estado.configuracion.lentitud} veces más lento`,
    apagado: 'apagado',
  };
  return {
    id,
    padre: null,
    nombre: id === 'pagos' ? 'Servicio de pagos' : 'Catálogo',
    valor: valores[estado.destinos[id].salud],
    explicacion:
      id === 'pagos'
        ? 'Hace falta para cada compra. Atiende unas pocas a la vez y las demás esperan en su cola.'
        : 'Contesta a las consultas. No tiene nada que ver con pagos.',
    cifras: [
      cifra('Llamadas que se le han hecho', enCifras(llamadas)),
      cifra(id === 'pagos' ? 'Cobros hechos' : 'Consultas hechas', enCifras(hechos)),
      cifra('Rechazadas por cola llena', enCifras(rechazadas)),
      cifra('Saltadas por llegar tarde', enCifras(saltados)),
      cifra('Trabajo tirado', `${trabajo === 0 ? 0 : Math.round((PORCENTAJE * trabajoTirado) / trabajo)} %`),
    ],
    partes: [`${id}/cola`, ...Array.from({ length: puestos }, (_, i) => `${id}/puesto-${i + 1}`)],
    relaciones: [],
  };
}

function cola(estado: EstadoDeCarga, destino: Destino): PiezaViva {
  const { cola: limite } = estado.configuracion.destinos[destino];
  const suyos = estado.destinos[destino].encargos.filter(({ puesto }) => puesto === null);
  const huerfanos = suyos.filter((uno) => quienEspera(estado, uno) === undefined).length;
  return {
    id: `${destino}/cola`,
    padre: destino,
    nombre: `Cola ${CORTO[destino].de}`,
    valor: suyos.length === 0 ? 'vacía' : `${suyos.length} esperando`,
    explicacion:
      limite === null
        ? 'No tiene límite. Si llega más trabajo del que se puede hacer, crece y crece, y la espera con ella.'
        : `Como mucho caben ${limite}. A quien no cabe se le dice que no en el acto, y así los que están dentro no esperan demasiado.`,
    cifras: [
      cifra('Sitios', limite === null ? 'sin límite' : `${limite}`),
      cifra('Ya no los espera nadie', `${huerfanos}`),
    ],
    partes: suyos.map(idDeEncargo),
    relaciones: [],
    cita: {
      recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures',
      lugar: '§ Queue Management',
    },
  };
}

function puesto(estado: EstadoDeCarga, destino: Destino, numero: number): PiezaViva {
  const suyo = estado.destinos[destino].encargos.find((uno) => uno.puesto === numero);
  return {
    id: `${destino}/puesto-${numero}`,
    padre: destino,
    nombre: `Puesto ${numero} ${CORTO[destino].de}`,
    valor: suyo === undefined ? 'libre' : `con la ${suyo.clase} ${suyo.numero}`,
    explicacion: 'Hace un encargo cada vez. Cuando acaba, coge el primero de la cola.',
    partes: suyo === undefined ? [] : [idDeEncargo(suyo)],
    relaciones: [],
  };
}

/** Lo que se ve son los fallos y la prueba, que es lo que el cortacircuitos guarda. La hora la mira al llamar. */
function plomos(estado: EstadoDeCarga): PiezaViva | null {
  const { umbral = 0, descansoMs = 0 } = estado.configuracion.plomos ?? {};
  if (umbral === 0) return null;
  const { fallos, ultimoFallo, prueba } = estado.plomos;
  const saltado = fallos >= umbral;
  return {
    id: 'plomos',
    padre: null,
    nombre: 'Cortacircuitos',
    ingles: 'circuit breaker',
    valor: !saltado
      ? 'deja pasar las llamadas'
      : prueba === null
        ? 'ha saltado'
        : 'deja pasar una llamada de prueba',
    explicacion: `Está entre la tienda y pagos. Tras ${umbral} fallos seguidos deja de llamar, y pasado un descanso prueba con una sola llamada. El descanso se cuenta desde el último fallo, aunque sea el de una llamada que había salido antes.`,
    cifras: [
      cifra('Fallos seguidos', `${fallos} de ${umbral}`),
      cifra('Llamadas que no dejó salir', enCifras(estado.cortadas)),
      ...(saltado && prueba === null
        ? [cifra('Volverá a probar', `a los ${enMilisegundos(ultimoFallo + descansoMs * 1000)}`)]
        : []),
    ],
    partes: [],
    relaciones: [
      { tipo: 'protege', hacia: 'pagos', explicacion: 'Cuando ha saltado, no le llega ninguna llamada.' },
    ],
    cita: { recurso: '16_gui_2014_fowler_circuit_breaker', lugar: '§ Circuit Breaker' },
  };
}

function cuentas(estado: EstadoDeCarga): PiezaViva {
  const suyas = clasesEnUso(estado).map((clase) => estado.cuentas[clase]);
  const servidas = suyas.reduce((suma, una) => suma + una.servidas, 0);
  const fallidas = suyas.reduce((suma, una) => suma + una.fallidas, 0);
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Cuentas',
    valor: `${servidas} con respuesta, ${fallidas} sin ella`,
    explicacion: 'Cómo les ha ido a los clientes que ya se han marchado.',
    partes: clasesEnUso(estado).map((clase) => `cuentas/${clase}`),
    relaciones: [],
  };
}

function cuentasDeClase(estado: EstadoDeCarga, clase: Clase): PiezaViva {
  const { llegadas, servidas, fallidas, esperaServidas, esperaMayor } = estado.cuentas[clase];
  return {
    id: `cuentas/${clase}`,
    padre: 'cuentas',
    nombre: clase === 'compra' ? 'Compras' : 'Consultas',
    valor: `${servidas} de ${llegadas} con respuesta`,
    explicacion: 'Las que faltan siguen dentro o se marcharon sin nada.',
    cifras: [
      cifra('Sin respuesta', enCifras(fallidas)),
      cifra('Espera media', servidas === 0 ? 'todavía ninguna' : enMilisegundos(esperaServidas / servidas)),
      cifra('Espera más larga', servidas === 0 ? 'todavía ninguna' : enMilisegundos(esperaMayor)),
    ],
    partes: [],
    relaciones: [],
  };
}

function curva({ tramos }: EstadoDeCarga): PiezaViva {
  return {
    id: 'curva',
    padre: null,
    nombre: 'Gráfica de pagos',
    valor: tramos.length === 1 ? '1 tramo' : `${tramos.length} tramos`,
    explicacion:
      'Cuántas llamadas recibe pagos en cada tramo, cuántos clientes tienen respuesta y cuántos encargos se le quedan dentro.',
    partes: tramos.map((_, i) => `curva/tramo-${i + 1}`),
    relaciones: [],
  };
}

function tramo({ tramos }: EstadoDeCarga, tramoMs: number, numero: number): PiezaViva | null {
  const suyo = tramos[numero - 1];
  if (suyo === undefined) return null;
  return {
    id: `curva/tramo-${numero}`,
    padre: 'curva',
    nombre: `De ${enCifras((numero - 1) * tramoMs)} a ${enCifras(numero * tramoMs)} ms`,
    valor: `${suyo.enPagos} en pagos al acabar`,
    explicacion: 'Si las llamadas suben y las respuestas no, el trabajo se está yendo a otra parte.',
    cifras: [
      cifra('Llamadas a pagos', `${suyo.llamadas}`),
      cifra('Clientes con respuesta', `${suyo.servidas}`),
      cifra('Clientes sin respuesta', `${suyo.fallidas}`),
    ],
    partes: [],
    relaciones: [],
  };
}

const numeroDe = (id: IdPieza, patron: RegExp): number => Number(patron.exec(id)?.[1] ?? 0);

function enLaTienda(estado: EstadoDeCarga, id: IdPieza): PiezaViva | null {
  if (id === 'tienda') return tienda(estado);
  if (id === 'tienda/espera') return hayLimite(estado) ? espera(estado) : null;
  const { compartimentos } = estado.configuracion;
  if (id === 'tienda/hilos') return compartimentos === null ? hilos(estado, id, null) : null;
  const clase = clasesEnUso(estado).find((una) => id === `tienda/${una}s`);
  return clase === undefined || compartimentos === null ? null : hilos(estado, id, clase);
}

function enUnDestino(estado: EstadoDeCarga, destino: Destino, id: IdPieza): PiezaViva | null {
  if (id === destino) return destinoEntero(estado, destino);
  if (id === `${destino}/cola`) return cola(estado, destino);
  const numero = numeroDe(id.slice(destino.length), /^\/puesto-([1-9]\d*)$/u);
  const { puestos } = estado.configuracion.destinos[destino];
  return numero >= 1 && numero <= puestos ? puesto(estado, destino, numero) : null;
}

export function examinarCarga(estado: EstadoDeCarga, id: IdPieza): PiezaViva | null {
  const { peticiones, destinos, configuracion } = estado;
  const [raiz = ''] = id.split('/');
  if (raiz === 'tienda') return enLaTienda(estado, id);
  if (id === 'plomos') return plomos(estado);
  if (id === 'cuentas') return cuentas(estado);
  if (raiz === 'cuentas') {
    const clase = clasesEnUso(estado).find((una) => id === `cuentas/${una}`);
    return clase === undefined ? null : cuentasDeClase(estado, clase);
  }
  if (raiz === 'curva') {
    if (configuracion.tramoMs === null) return null;
    if (id === 'curva') return curva(estado);
    return tramo(estado, configuracion.tramoMs, numeroDe(id, /^curva\/tramo-([1-9]\d*)$/u));
  }
  const enUso = destinosEnUso(configuracion);
  const destino = enUso.find((uno) => uno === raiz);
  if (destino !== undefined) return enUnDestino(estado, destino, id);
  const suya = peticiones.find((una) => idDePeticion(una) === id);
  if (suya !== undefined) return peticion(estado, suya);
  for (const uno of enUso) {
    const suyo = destinos[uno].encargos.find((otro) => idDeEncargo(otro) === id);
    if (suyo !== undefined) return encargo(estado, uno, suyo);
  }
  return null;
}
