/**
 * Motor de la mesa `lab11/raft`: el tiempo, los cables y las máquinas que se apagan. Lo que decide cada
 * servidor está en `reglas.ts`; aquí se le entregan los mensajes, se le vence el plazo y se apunta lo que
 * ha pasado.
 */
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  SIN_HORA,
  buscarMensaje,
  cablesDe,
  cablesEntre,
  cortar,
  duplicar,
  enviar,
  hayCable,
  reparar,
  retirar,
  retrasar,
  sePierde,
} from '../comun/red.ts';
import type { AccionDeRaft, Disco } from './acciones.ts';
import {
  buscarServidor,
  condicionesDe,
  condicionesDeRed,
  conPlazo,
  conServidor,
  encendidos,
  grupoDe,
  hayReloj,
  iniciar,
  lideres,
  mayoria,
} from './estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft, MensajeDeRaft } from './estado.ts';
import { invariantesDeRaft } from './invariantes.ts';
import { numero } from '../comun/texto.ts';
import { describirAccion, narrarSuceso } from './narracion.ts';
import { examinarPieza, piezasDeRaft } from './piezas.ts';
import {
  apagar,
  apuntar,
  atender,
  cuantosHacenFalta,
  encender,
  entradasPara,
  entradasParaTodos,
  presentarse,
  ultimaPosicion,
} from './reglas.ts';
import type { Envio, IdServidor, Servidor } from './reglas.ts';
import type { MensajeContado, MotivoDeRechazo, NoLlega, ResultadoDeCopia, SucesoDeRaft } from './sucesos.ts';

interface Transicion {
  readonly estado: EstadoDeRaft;
  readonly sucesos: readonly SucesoDeRaft[];
}

const rechazar = (
  estado: EstadoDeRaft,
  motivo: MotivoDeRechazo,
  servidor: IdServidor | null = null,
): Transicion => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo, servidor }],
});

/**
 * Pone de camino lo que un servidor quiere mandar. Lo que va por un cable cortado se pierde nada más salir, y sin
 * reloj también lo que va a una máquina apagada: así no hay que entregarlo para que no pase nada.
 */
function mandar(
  estado: EstadoDeRaft,
  de: IdServidor,
  envios: readonly Envio[],
): {
  readonly estado: EstadoDeRaft;
  readonly mensajes: readonly MensajeDeRaft[];
  readonly noLlegan: readonly NoLlega[];
} {
  const mensajes: MensajeDeRaft[] = [];
  const noLlegan: NoLlega[] = [];
  let { red } = estado;
  for (const { a, carga } of envios) {
    if (!hayReloj(estado) && buscarServidor(estado, a)?.encendido !== true) {
      noLlegan.push({ a, carga, porque: 'esta-apagado' });
      continue;
    }
    const salida = enviar(red, { de, a, carga }, estado.ahora, condicionesDeRed(estado));
    ({ red } = salida);
    if (salida.mensaje === null) noLlegan.push({ a, carga, porque: 'cable-cortado' });
    else mensajes.push(salida.mensaje);
  }
  return { estado: { ...estado, red }, mensajes, noLlegan };
}

const resumen = ({ id, de, a, carga }: MensajeDeRaft) => ({ id, de, a, carga });

/** Le vence el plazo a un servidor: el líder manda un latido y cualquier otro se presenta. */
function vencer(estado: EstadoDeRaft, servidor: Servidor, adelantado: boolean): Transicion {
  if (servidor.papel === 'lider') {
    const vence = hayReloj(estado) ? estado.ahora + estado.escena.latido : SIN_HORA;
    const con = conServidor(estado, { ...servidor, vence });
    const { estado: siguiente, mensajes, noLlegan } = mandar(con, servidor.id, entradasParaTodos(servidor));
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'late', lider: servidor.id, adelantado, mensajes: mensajes.map(resumen), noLlegan }],
    };
  }
  const { servidor: candidato, envios, gana } = presentarse(servidor, condicionesDe(estado));
  const listo = gana && hayReloj(estado) ? { ...candidato, vence: estado.ahora } : candidato;
  const con = conServidor(estado, gana ? listo : conPlazo(candidato, estado.escena, estado.ahora));
  const { estado: siguiente, mensajes, noLlegan } = mandar(con, servidor.id, envios);
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'se-presenta',
        servidor: servidor.id,
        mandato: candidato.mandato,
        repite: servidor.papel === 'candidato',
        adelantado,
        gana,
        mensajes: mensajes.map(resumen),
        noLlegan,
      },
    ],
  };
}

/** Un mensaje llega a su destino y el servidor hace con él lo que mandan las reglas. */
function entregar(estado: EstadoDeRaft, mensaje: MensajeDeRaft): Transicion {
  const sinEl: EstadoDeRaft = { ...estado, red: retirar(estado.red, mensaje.id) };
  const destino = buscarServidor(sinEl, mensaje.a);
  if (destino?.encendido !== true) {
    return { estado: sinEl, sucesos: [{ tipo: 'no-hay-nadie', mensaje: resumen(mensaje) }] };
  }
  const reaccion = atender(destino, mensaje.de, mensaje.carga, condicionesDe(sinEl));
  const gana = reaccion.servidor.papel === 'lider' && destino.papel !== 'lider';
  const conSuPlazo = (() => {
    if (gana) return { ...reaccion.servidor, vence: hayReloj(sinEl) ? sinEl.ahora : SIN_HORA };
    return reaccion.rearma ? conPlazo(reaccion.servidor, sinEl.escena, sinEl.ahora) : reaccion.servidor;
  })();
  const {
    estado: siguiente,
    mensajes,
    noLlegan,
  } = mandar(conServidor(sinEl, conSuPlazo), mensaje.a, reaccion.envios);
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'llega',
        mensaje: resumen(mensaje),
        efecto: reaccion.efecto,
        deja: reaccion.deja,
        mandatoAnterior: destino.mandato,
        mandato: reaccion.servidor.mandato,
        contesta: mensajes[0]?.id ?? null,
        noLlegan,
      },
    ],
  };
}

function recibirDeLaRed(estado: EstadoDeRaft, mensaje: MensajeDeRaft): Transicion {
  if (sePierde(condicionesDeRed(estado), mensaje)) {
    return {
      estado: { ...estado, red: retirar(estado.red, mensaje.id) },
      sucesos: [{ tipo: 'se-pierde', mensaje: resumen(mensaje), aposta: false }],
    };
  }
  return entregar(estado, mensaje);
}

function pedir(estado: EstadoDeRaft, id: IdServidor): Transicion {
  const servidor = buscarServidor(estado, id);
  if (servidor?.encendido !== true) return rechazar(estado, 'esta-apagado', id);
  if (servidor.papel !== 'lider') return rechazar(estado, 'no-es-lider', id);
  const orden = estado.ordenes;
  const { servidor: conEntrada, aplicadas } = apuntar(servidor, orden, condicionesDe(estado));
  const porRondas = estado.escena.grano === 'ronda';
  const vence = hayReloj(estado) ? estado.ahora + estado.escena.latido : SIN_HORA;
  const con = conServidor({ ...estado, ordenes: orden + 1 }, { ...conEntrada, vence });
  const {
    estado: siguiente,
    mensajes,
    noLlegan,
  } = mandar(con, id, porRondas ? [] : entradasParaTodos(conEntrada));
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'apunta',
        lider: id,
        orden,
        posicion: ultimaPosicion(conEntrada),
        mandato: servidor.mandato,
        aplicadas,
        mensajes: mensajes.map(resumen),
        noLlegan,
      },
    ],
  };
}

function apagarServidor(estado: EstadoDeRaft, id: IdServidor, vuelve = false): Transicion {
  const servidor = buscarServidor(estado, id);
  if (servidor?.encendido !== true) return rechazar(estado, 'esta-apagado', id);
  return {
    estado: conServidor(estado, apagar(servidor, SIN_HORA)),
    sucesos: [{ tipo: 'se-apaga', servidor: id, papel: servidor.papel, mandato: servidor.mandato, vuelve }],
  };
}

/** Lo suyo que se ve distinto. Al reiniciar, casi todo puede quedar como estaba. */
const suyasQueCambian = (id: IdServidor, antes: EstadoDeRaft, ahora: EstadoDeRaft): readonly string[] =>
  [id, ...['disco', 'voto', 'letrero', 'plazo'].map((parte) => `${id}-${parte}`)].filter((pieza) =>
    haCambiado(examinarPieza(antes, pieza), examinarPieza(ahora, pieza)),
  );

function encenderServidor(estado: EstadoDeRaft, id: IdServidor, disco: Disco, antes = estado): Transicion {
  const servidor = buscarServidor(estado, id);
  if (servidor === undefined || servidor.encendido) return rechazar(estado, 'esta-encendido', id);
  const arrancado = encender(servidor, disco === 'vacio', condicionesDe(estado));
  const conCuenta: EstadoDeRaft = {
    ...estado,
    discosVacios: estado.discosVacios + (disco === 'vacio' ? 1 : 0),
  };
  const siguiente = conServidor(conCuenta, conPlazo(arrancado, estado.escena, estado.ahora));
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'se-enciende',
        servidor: id,
        disco,
        mandato: arrancado.mandato,
        voto: arrancado.voto,
        entradas: arrancado.registro.length,
        olvidaElVoto: servidor.mandato !== arrancado.mandato,
        olvidaElRegistro: servidor.registro.length !== arrancado.registro.length,
        cambian: suyasQueCambian(id, antes, siguiente),
      },
    ],
  };
}

function reiniciar(estado: EstadoDeRaft, id: IdServidor, disco: Disco): Transicion {
  const apagado = apagarServidor(estado, id, true);
  if (apagado.estado === estado) return apagado;
  const vuelta = encenderServidor(apagado.estado, id, disco, estado);
  return {
    estado: { ...vuelta.estado, reinicios: estado.reinicios + 1 },
    sucesos: [...apagado.sucesos, ...vuelta.sucesos],
  };
}

function cortarCables(
  estado: EstadoDeRaft,
  pedidos: readonly string[],
  lado: readonly IdServidor[] | null,
): Transicion {
  if (pedidos.length === 0) return rechazar(estado, 'no-hay-cable');
  const cables = pedidos.filter((cable) => !estado.red.cortados.includes(cable));
  if (cables.length === 0) return rechazar(estado, 'ya-esta-cortado');
  const { red, perdidos } = cortar(estado.red, cables);
  return {
    estado: { ...estado, red },
    sucesos: [
      {
        tipo: 'se-cortan',
        cables,
        lados: lado === null ? null : [lado, grupoDe(estado).filter((id) => !lado.includes(id))],
        perdidos: perdidos.map(resumen),
      },
    ],
  };
}

function repararCables(estado: EstadoDeRaft, pedidos: readonly string[]): Transicion {
  const cables = pedidos.filter((cable) => estado.red.cortados.includes(cable));
  if (cables.length === 0) return rechazar(estado, 'no-esta-cortado');
  const red = reparar(estado.red, cables);
  return {
    estado: { ...estado, red },
    sucesos: [{ tipo: 'se-reparan', cables, enteros: red.cortados.length === 0 }],
  };
}

/** El cable que une a dos servidores del grupo; ninguno si son el mismo o si alguno no está. */
const entreDos = (estado: EstadoDeRaft, uno: IdServidor, otro: IdServidor): readonly string[] =>
  cablesDe(grupoDe(estado).filter((id) => id === uno || id === otro));

/** A cuáles de estos les llega algo de `de`: los que están encendidos y tienen el cable entero. */
const alcanzables = (
  estado: EstadoDeRaft,
  de: IdServidor,
  otros: readonly IdServidor[],
): readonly IdServidor[] =>
  otros.filter(
    (id) => id !== de && buscarServidor(estado, id)?.encendido === true && hayCable(estado.red, de, id),
  );

/** Nadie está tantos mandatos por detrás en estas escenas: es solo para que el bucle tenga fin. */
const INTENTOS = 50;

/** Una votación entera. Si pierde por ir atrasado de mandato, vuelve a presentarse con el siguiente. */
function convocar(estado: EstadoDeRaft, id: IdServidor, pedidos: readonly IdServidor[]): Transicion {
  const aspirante = buscarServidor(estado, id);
  if (aspirante?.encendido !== true) return rechazar(estado, 'esta-apagado', id);
  if (aspirante.papel === 'lider') return rechazar(estado, 'ya-es-lider', id);
  const condiciones = condicionesDe(estado);
  const alcanza = alcanzables(
    estado,
    id,
    grupoDe(estado).filter((otro) => pedidos.includes(otro)),
  );
  const depuestos = new Set<IdServidor>();
  const retirados = new Set<IdServidor>();
  let siguiente = estado;
  for (let intentos = 1; ; intentos += 1) {
    const antes = buscarServidor(siguiente, id) ?? aspirante;
    const { servidor: candidato, envios, gana: solo } = presentarse(antes, condiciones);
    siguiente = conServidor(siguiente, candidato);
    const votan: IdServidor[] = [];
    const niegan: {
      readonly de: IdServidor;
      readonly motivo: 'mandato-viejo' | 'ya-ha-votado' | 'registro-atrasado';
    }[] = [];
    const respuestas: { readonly de: IdServidor; readonly envio: Envio }[] = [];
    for (const { a, carga } of envios) {
      const votante = alcanza.includes(a) ? buscarServidor(siguiente, a) : undefined;
      if (votante === undefined) continue;
      const reaccion = atender(votante, id, carga, condiciones);
      if (reaccion.deja === 'lider') depuestos.add(a);
      if (reaccion.deja === 'candidato') retirados.add(a);
      if (reaccion.efecto.tipo === 'vota') votan.push(a);
      if (reaccion.efecto.tipo === 'niega-el-voto') niegan.push({ de: a, motivo: reaccion.efecto.motivo });
      siguiente = conServidor(siguiente, reaccion.servidor);
      respuestas.push(...reaccion.envios.map((envio) => ({ de: a, envio })));
    }
    for (const { de, envio } of respuestas) {
      const quien = buscarServidor(siguiente, id) ?? candidato;
      siguiente = conServidor(siguiente, atender(quien, de, envio.carga, condiciones).servidor);
    }
    const gana = solo || buscarServidor(siguiente, id)?.papel === 'lider';
    const podria = alcanza.length + 1 >= cuantosHacenFalta(condiciones);
    const leFaltaMandato = niegan.some(({ motivo }) => motivo !== 'registro-atrasado');
    if (gana || !podria || !leFaltaMandato || intentos === INTENTOS) {
      return {
        estado: siguiente,
        sucesos: [
          {
            tipo: 'eleccion',
            candidato: id,
            mandato: candidato.mandato,
            intentos,
            votan,
            niegan,
            callan: grupoDe(estado).filter((otro) => otro !== id && !alcanza.includes(otro)),
            necesita: cuantosHacenFalta(condiciones),
            gana,
            depuestos: [...depuestos].toSorted(),
            retirados: [...retirados].toSorted(),
          },
        ],
      };
    }
  }
}

/** El líder manda a otro lo que cree que le falta, y le llega la respuesta. */
function copiar(estado: EstadoDeRaft, de: IdServidor, a: IdServidor): Transicion {
  const lider = buscarServidor(estado, de);
  if (lider?.encendido !== true) return rechazar(estado, 'esta-apagado', de);
  if (lider.papel !== 'lider') return rechazar(estado, 'no-es-lider', de);
  const envio = entradasPara(lider, a);
  const seguidor = buscarServidor(estado, a);
  if (envio?.carga.tipo !== 'entradas' || seguidor === undefined) return rechazar(estado, 'es-el-mismo', de);
  if (alcanzables(estado, de, [a]).length === 0) return rechazar(estado, 'no-llega', a);
  const condiciones = condicionesDe(estado);
  const reaccion = atender(seguidor, de, envio.carga, condiciones);
  let siguiente = conServidor(estado, reaccion.servidor);
  const [respuesta] = reaccion.envios;
  const vuelta = respuesta === undefined ? null : atender(lider, a, respuesta.carga, condiciones);
  if (vuelta !== null) siguiente = conServidor(siguiente, vuelta.servidor);
  const resultado: ResultadoDeCopia = (() => {
    const { efecto } = reaccion;
    if (efecto.tipo === 'guarda') {
      const suyas = vuelta?.efecto.tipo === 'sabe-que-coincide' ? vuelta.efecto.aplicadas : [];
      return {
        tipo: 'guarda',
        coinciden: envio.carga.posicionAnterior + envio.carga.entradas.length,
        borradas: efecto.borradas,
        nuevas: efecto.nuevas,
        enElSeguidor: efecto.aplicadas,
        enElLider: suyas,
      };
    }
    if (efecto.tipo === 'no-casa') {
      return { tipo: 'no-casa', posicion: efecto.posicion, pedido: efecto.pedido, tiene: efecto.tiene };
    }
    return { tipo: 'lider-viejo', mandato: seguidor.mandato };
  })();
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'copia',
        lider: de,
        seguidor: a,
        mandato: lider.mandato,
        entradas: envio.carga.entradas,
        resultado,
        deja: reaccion.deja,
        eraDelMismo: seguidor.mandato === lider.mandato,
        seRetiraPor: vuelta?.deja === 'lider' ? vuelta.servidor.mandato : null,
      },
    ],
  };
}

/** Lo próximo que va a ocurrir y a qué hora. */
type Proximo =
  | { readonly tipo: 'previsto'; readonly en: number; readonly accion: AccionDeRaft }
  | { readonly tipo: 'mensaje'; readonly en: number; readonly mensaje: MensajeDeRaft }
  | { readonly tipo: 'plazo'; readonly en: number; readonly servidor: Servidor };

/** Si dos cosas caen en el mismo milisegundo, primero lo previsto, después los mensajes y al final los plazos. */
function proximo(estado: EstadoDeRaft): Proximo | null {
  const [previsto] = estado.guion;
  const [mensaje] = estado.red.mensajes;
  const candidatos: Proximo[] = [];
  if (previsto !== undefined) candidatos.push({ tipo: 'previsto', ...previsto });
  if (mensaje !== undefined) candidatos.push({ tipo: 'mensaje', en: mensaje.llegada, mensaje });
  for (const servidor of encendidos(estado)) candidatos.push({ tipo: 'plazo', en: servidor.vence, servidor });
  return candidatos.reduce<Proximo | null>(
    (primero, otro) => (primero === null || otro.en < primero.en ? otro : primero),
    null,
  );
}

/** Los latidos que llegan sin novedad y sus respuestas no merecen un paso cada uno. */
function esRutina(suceso: SucesoDeRaft, estado: EstadoDeRaft): boolean {
  if (suceso.tipo === 'no-hay-nadie') return true;
  if (suceso.tipo !== 'llega' || suceso.deja === 'lider' || suceso.deja === 'candidato') return false;
  if (suceso.mandato !== suceso.mandatoAnterior) return false;
  const { efecto } = suceso;
  if (efecto.tipo === 'llega-tarde') return true;
  if (efecto.tipo === 'guarda') {
    return efecto.nuevas.length + efecto.borradas.length + efecto.aplicadas.length === 0;
  }
  if (efecto.tipo !== 'sabe-que-coincide' || efecto.aplicadas.length > 0) return false;
  const lider = buscarServidor(estado, suceso.mensaje.a);
  return !efecto.avanza || (lider !== undefined && efecto.posicion <= lider.confirmado);
}

/** Un líder manda un latido cada pocos milisegundos, así que siempre se llega pronto a algo que contar. */
const TRAMO = 1000;

/** Marca los mensajes que no estaban al empezar el paso ni están al acabarlo. */
function marcarFugaces(suceso: SucesoDeRaft, antes: EstadoDeRaft, ahora: EstadoDeRaft): SucesoDeRaft {
  const marcar = (mensaje: MensajeContado): MensajeContado =>
    [antes, ahora].some(({ red }) => buscarMensaje(red, mensaje.id) !== undefined)
      ? mensaje
      : { ...mensaje, fugaz: true };
  if (suceso.tipo === 'llega' || suceso.tipo === 'no-hay-nadie' || suceso.tipo === 'se-pierde') {
    return { ...suceso, mensaje: marcar(suceso.mensaje) };
  }
  return suceso.tipo === 'se-cortan' ? { ...suceso, perdidos: suceso.perdidos.map(marcar) } : suceso;
}

function seguir(estado: EstadoDeRaft): Transicion {
  if (!hayReloj(estado)) return rechazar(estado, 'no-hay-reloj');
  let actual = estado;
  const atendidos = new Set<IdServidor>();
  const repetidos = new Set<IdServidor>();
  const callados = new Set<IdServidor>();
  for (let hecho = 0; hecho < TRAMO; hecho += 1) {
    const que = proximo(actual);
    if (que === null) break;
    // Un mensaje atrasado por el lector o un plazo ya vencido ocurren ahora, no en el pasado.
    const alli: EstadoDeRaft = { ...actual, ahora: Math.max(actual.ahora, que.en) };
    const paso = ((): Transicion => {
      switch (que.tipo) {
        case 'previsto':
          return aplicar({ ...alli, guion: alli.guion.slice(1) }, que.accion);
        case 'mensaje':
          return recibirDeLaRed(alli, que.mensaje);
        case 'plazo':
          return vencer(alli, que.servidor, false);
      }
    })();
    actual = paso.estado;
    const interesantes = paso.sucesos.filter((suceso) => !esRutina(suceso, paso.estado));
    if (interesantes.length > 0) {
      const rutina: readonly SucesoDeRaft[] =
        atendidos.size + repetidos.size + callados.size === 0
          ? []
          : [
              {
                tipo: 'rutina',
                atendidos: [...atendidos].toSorted(),
                repetidos: [...repetidos].toSorted(),
                callados: [...callados].toSorted(),
              },
            ];
      const contados = interesantes.map((suceso) => marcarFugaces(suceso, estado, paso.estado));
      return { estado: actual, sucesos: [...rutina, ...contados] };
    }
    for (const suceso of paso.sucesos) {
      if (suceso.tipo === 'no-hay-nadie') callados.add(suceso.mensaje.a);
      if (suceso.tipo === 'llega' && suceso.efecto.tipo === 'guarda') {
        const { a, carga } = suceso.mensaje;
        const traia = carga.tipo === 'entradas' && carga.entradas.length > 0;
        (traia ? repetidos : atendidos).add(a);
      }
    }
  }
  return actual === estado
    ? rechazar(estado, 'no-queda-nada')
    : { estado: actual, sucesos: [{ tipo: 'silencio' }] };
}

function conMensaje(
  estado: EstadoDeRaft,
  id: string,
  hacer: (mensaje: MensajeDeRaft) => Transicion,
): Transicion {
  const mensaje = buscarMensaje(estado.red, id);
  return mensaje === undefined ? rechazar(estado, 'no-esta-de-camino') : hacer(mensaje);
}

/** A quién nombra una acción que no tendría sentido con alguien que no está en el grupo. */
function nombrados(accion: AccionDeRaft): readonly IdServidor[] {
  if ('servidor' in accion) return [accion.servidor];
  return 'de' in accion ? [accion.de, accion.a] : [];
}

function aplicar(estado: EstadoDeRaft, accion: AccionDeRaft): Transicion {
  const ausente = nombrados(accion).find((id) => buscarServidor(estado, id) === undefined);
  if (ausente !== undefined) return rechazar(estado, 'no-esta', ausente);
  switch (accion.tipo) {
    case 'seguir':
      return seguir(estado);
    case 'entregar':
      return conMensaje(estado, accion.mensaje, (mensaje) => entregar(estado, mensaje));
    case 'retrasar':
      return conMensaje(estado, accion.mensaje, (mensaje) => {
        if (!hayReloj(estado)) return rechazar(estado, 'no-hay-reloj');
        if (!(Number.isSafeInteger(accion.ms) && accion.ms > 0)) return rechazar(estado, 'retraso-imposible');
        return {
          estado: { ...estado, red: retrasar(estado.red, mensaje.id, accion.ms) },
          sucesos: [{ tipo: 'se-retrasa', mensaje: resumen(mensaje), ms: accion.ms }],
        };
      });
    case 'perder':
      return conMensaje(estado, accion.mensaje, (mensaje) => ({
        estado: { ...estado, red: retirar(estado.red, mensaje.id) },
        sucesos: [{ tipo: 'se-pierde', mensaje: resumen(mensaje), aposta: true }],
      }));
    case 'duplicar':
      return conMensaje(estado, accion.mensaje, (mensaje) => {
        const doble = duplicar(estado.red, mensaje.id, estado.ahora, condicionesDeRed(estado));
        return {
          estado: { ...estado, red: doble.red },
          sucesos: [
            { tipo: 'se-duplica', mensaje: resumen(mensaje), copia: doble.mensaje?.id ?? mensaje.id },
          ],
        };
      });
    case 'cortar':
      return cortarCables(estado, entreDos(estado, accion.uno, accion.otro), null);
    case 'reparar':
      return repararCables(estado, entreDos(estado, accion.uno, accion.otro));
    case 'partir': {
      const lado = grupoDe(estado).filter((id) => accion.lado.includes(id));
      return cortarCables(estado, cablesEntre(grupoDe(estado), lado), lado);
    }
    case 'reparar-todo':
      return repararCables(estado, estado.red.cortados);
    case 'apagar':
      return apagarServidor(estado, accion.servidor);
    case 'encender':
      return encenderServidor(estado, accion.servidor, accion.disco);
    case 'reiniciar':
      return reiniciar(estado, accion.servidor, accion.disco);
    case 'adelantar': {
      const servidor = buscarServidor(estado, accion.servidor);
      if (servidor?.encendido !== true) return rechazar(estado, 'esta-apagado', accion.servidor);
      if (estado.escena.grano === 'ronda') return convocar(estado, servidor.id, grupoDe(estado));
      return vencer(estado, servidor, true);
    }
    case 'pedir':
      return pedir(estado, accion.servidor);
    case 'convocar':
      return estado.escena.grano === 'ronda'
        ? convocar(estado, accion.servidor, accion.alcanza)
        : rechazar(estado, 'va-por-mensajes', accion.servidor);
    case 'copiar':
      return estado.escena.grano === 'ronda'
        ? copiar(estado, accion.de, accion.a)
        : rechazar(estado, 'va-por-mensajes', accion.de);
  }
}

/** Todas las maneras de elegir `cuantos` de una lista, en orden. */
function combinaciones<Dato>(lista: readonly Dato[], cuantos: number): readonly (readonly Dato[])[] {
  if (cuantos === 0) return [[]];
  return lista.flatMap((primero, indice) =>
    combinaciones(lista.slice(indice + 1), cuantos - 1).map((resto) => [primero, ...resto]),
  );
}

/** Si mandarle algo a este seguidor serviría de algo. */
function quedaPorCopiar(lider: Servidor, seguidor: Servidor): boolean {
  const cuenta = lider.cuentas.find(({ id }) => id === seguidor.id);
  return (
    seguidor.mandato !== lider.mandato ||
    seguidor.confirmado < lider.confirmado ||
    cuenta?.coincide !== ultimaPosicion(lider)
  );
}

/** Por rondas, lo que podría ocurrir ahora sin que se rompa nada más, primero lo que haría un grupo tranquilo. */
function rondasPosibles(estado: EstadoDeRaft): readonly AccionDeRaft[] {
  const { topes, alcance } = estado.escena;
  const acciones: AccionDeRaft[] = [];
  const quienesMandan = lideres(estado);
  for (const { id, registro, mandato } of quienesMandan) {
    // Una orden por mandato basta para distinguir lo que escribió cada líder.
    if (estado.ordenes < topes.ordenes && registro.at(-1)?.mandato !== mandato) {
      acciones.push({ tipo: 'pedir', servidor: id });
    }
  }
  for (const lider of quienesMandan) {
    for (const a of alcanzables(estado, lider.id, grupoDe(estado))) {
      const seguidor = buscarServidor(estado, a);
      if (seguidor !== undefined && quedaPorCopiar(lider, seguidor)) {
        acciones.push({ tipo: 'copiar', de: lider.id, a });
      }
    }
  }
  for (const servidor of encendidos(estado)) {
    if (servidor.papel === 'lider') continue;
    const cerca = alcanzables(estado, servidor.id, grupoDe(estado));
    const faltan = mayoria(estado) - 1;
    if (cerca.length < faltan) continue;
    for (const alcanza of alcance === 'todos' ? [cerca] : combinaciones(cerca, faltan)) {
      const visto = alcanza.map((id) => buscarServidor(estado, id)?.mandato ?? 0);
      if (Math.max(servidor.mandato, ...visto) < topes.mandato) {
        acciones.push({ tipo: 'convocar', servidor: servidor.id, alcanza });
      }
    }
  }
  if (estado.reinicios < topes.reinicios) {
    for (const { id, mandato } of encendidos(estado)) {
      if (mandato > 0) acciones.push({ tipo: 'reiniciar', servidor: id, disco: 'intacto' });
    }
  }
  return acciones;
}

const mismaAccion = (una: AccionDeRaft, otra: AccionDeRaft): boolean =>
  JSON.stringify(una) === JSON.stringify(otra);

function alternativas(estado: EstadoDeRaft): readonly AccionDeRaft[] {
  const { grano } = estado.escena;
  if (grano === 'reloj') return proximo(estado) === null ? [] : [{ tipo: 'seguir' }];
  const posibles: readonly AccionDeRaft[] =
    grano === 'mensaje'
      ? estado.red.mensajes.map(({ id }) => ({ tipo: 'entregar', mensaje: id }))
      : rondasPosibles(estado);
  const [previsto] = estado.guion;
  if (previsto === undefined) return posibles;
  return [previsto.accion, ...posibles.filter((accion) => !mismaAccion(accion, previsto.accion))];
}

/** Sin reloj, lo previsto que ya no se puede hacer se salta. */
function guionPosible(estado: EstadoDeRaft): EstadoDeRaft {
  if (hayReloj(estado)) return estado;
  const desde = estado.guion.findIndex(({ accion }) => aplicar(estado, accion).estado !== estado);
  const guion = desde === -1 ? [] : estado.guion.slice(desde);
  return guion.length === estado.guion.length ? estado : { ...estado, guion };
}

function reducir(estado: EstadoDeRaft, accion: AccionDeRaft): Transicion {
  const [previsto] = estado.guion;
  const estabaPrevista = !hayReloj(estado) && previsto !== undefined && mismaAccion(previsto.accion, accion);
  const transicion = aplicar(estado, accion);
  if (transicion.estado === estado) return transicion;
  const hecho = estabaPrevista
    ? { ...transicion.estado, guion: transicion.estado.guion.slice(1) }
    : transicion.estado;
  return { estado: guionPosible(hecho), sucesos: transicion.sucesos };
}

export const motorDeRaft: Motor<ConfiguracionDeRaft, EstadoDeRaft, AccionDeRaft, SucesoDeRaft> = {
  id: 'lab11/raft',
  iniciar: (configuracion) => guionPosible(iniciar(configuracion)),
  reducir,
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: (accion, estado) => describirAccion(accion, estado, reducir),
  reloj: {
    momento: ({ ahora }) => ahora,
    describir: (momento) => (momento === SIN_HORA ? 'sin reloj' : `${numero(momento)} ms`),
  },
  narrar: narrarSuceso,
  piezas: piezasDeRaft,
  examinar: examinarPieza,
  invariantes: invariantesDeRaft,
};
