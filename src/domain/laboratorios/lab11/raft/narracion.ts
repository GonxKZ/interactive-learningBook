/** Lo que ocurre en la mesa, contado con frases. */
import type { Narracion, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, enumerar, numero } from '../comun/texto.ts';
import type { AccionDeRaft } from './acciones.ts';
import { buscarServidor, letraDe } from './estado.ts';
import type { EstadoDeRaft } from './estado.ts';
import type { Carga, Efecto, Entrada, IdServidor, MotivoDeNegativa } from './reglas.ts';
import type { MensajeContado, MotivoDeRechazo, NoLlega, SucesoDeRaft } from './sucesos.ts';

export const nombre = (id: IdServidor): string => id.toUpperCase();
export const nombres = (ids: readonly IdServidor[]): string => enumerar(ids.map(nombre));
export const letras = (entradas: readonly Entrada[]): string =>
  enumerar(entradas.map(({ orden }) => letraDe(orden)));

export const idDeMensaje = (id: string): string => `mensaje-${id}`;
/** El número que lleva detrás: `s1-s2-3` es el tercero que manda S1 a S2. */
export const numeroDeMensaje = (id: string): string => id.slice(id.lastIndexOf('-') + 1);
export const idDeCable = (cable: string): string => `cable-${cable}`;
export const idDeEntrada = (id: IdServidor, posicion: number): string => `${id}-entrada-${posicion}`;

const uno = (lista: readonly unknown[]): boolean => lista.length === 1;

/** «la petición de voto», «el latido», «la respuesta». */
export function queEs(carga: Carga): string {
  switch (carga.tipo) {
    case 'pide-voto':
      return 'la petición de voto';
    case 'voto':
      return carga.concedido ? 'el voto' : 'la negativa';
    case 'entradas': {
      if (carga.entradas.length === 0) return 'el latido';
      return uno(carga.entradas)
        ? `la entrada ${letras(carga.entradas)}`
        : `las entradas ${letras(carga.entradas)}`;
    }
    case 'acuse':
      return carga.aceptadas ? 'la respuesta' : 'el rechazo';
  }
}

/** «se pierde el latido», «se pierden las entradas B y C». */
const enPlural = (carga: Carga): boolean => carga.tipo === 'entradas' && carga.entradas.length > 1;

function porQueNoVota(motivo: MotivoDeNegativa, quien: string, candidato: string): string {
  switch (motivo) {
    case 'mandato-viejo':
      return `${quien} no vota a ${candidato}, que pide el voto para un mandato que ya pasó`;
    case 'ya-ha-votado':
      return `${quien} no vota a ${candidato}, porque en este mandato ya ha votado`;
    case 'registro-atrasado':
      return `${quien} no vota a ${candidato}: el registro de ${candidato} va por detrás del suyo`;
  }
}

/**
 * Lo que hace un líder con lo que acaba de confirmar. Solo contesta por lo que ha apuntado él en este mandato: a
 * quien pidió algo antes ya no le espera nadie.
 */
function aplicaYContesta(aplicadas: readonly Entrada[], mandato: number): string {
  const suyas = aplicadas.filter((entrada) => entrada.mandato === mandato);
  const ajenas = aplicadas.filter((entrada) => entrada.mandato !== mandato);
  if (ajenas.length === 0) return 'y contesta al cliente.';
  if (suyas.length === 0) {
    return `y no contesta a nadie, porque ${uno(ajenas) ? 'es de un mandato anterior' : 'son de mandatos anteriores'}.`;
  }
  const deAntes = uno(ajenas)
    ? `${letras(ajenas)}, que es de un mandato anterior`
    : `${ajenas.length < 4 ? letras(ajenas) : 'las demás'}, que son de mandatos anteriores`;
  return `y contesta a quien pidió ${letras(suyas)}. No tiene a quién contestar por ${deAntes}.`;
}

/** «el latido de S1, que es del mandato 1»; «las entradas B y C de S1, que son del mandato 1». */
const deSuMandato = ({ de, carga }: MensajeContado): string =>
  `${queEs(carga)} de ${nombre(de)}, que ${enPlural(carga) ? 'son' : 'es'} del mandato ${carga.mandato}`;

function contarEfecto(efecto: Efecto, mensaje: MensajeContado, mandato: number): string {
  const id = mensaje.a;
  const yo = nombre(id);
  switch (efecto.tipo) {
    case 'vota':
      return `${yo} vota a ${nombre(efecto.por)} en el mandato ${mandato}.`;
    case 'niega-el-voto': {
      if (efecto.votado === id) {
        return `${yo} no vota a ${nombre(efecto.a)}, porque en el mandato ${mandato} se ha votado a sí mismo.`;
      }
      if (efecto.votado !== null) {
        return `${yo} no vota a ${nombre(efecto.a)}, porque en el mandato ${mandato} ya votó a ${nombre(efecto.votado)}.`;
      }
      return `${porQueNoVota(efecto.motivo, yo, nombre(efecto.a))}.`;
    }
    case 'cuenta-un-voto':
      return efecto.gana
        ? `${yo} recibe el voto de ${nombre(efecto.de)}. Contando el suyo tiene ${efecto.votos}, los que hacen falta: es el líder del mandato ${mandato}.`
        : `${yo} recibe el voto de ${nombre(efecto.de)}. Contando el suyo tiene ${efecto.votos}, y necesita ${efecto.necesita}.`;
    case 'recibe-una-negativa':
      return `${yo} recibe la negativa de ${nombre(efecto.de)}.`;
    case 'guarda':
      return contarLoGuardado(efecto, mensaje);
    case 'no-casa':
      return efecto.tiene === null
        ? `${yo} rechaza lo que manda ${nombre(efecto.lider)}: va detrás de la posición ${efecto.posicion}, y ${yo} no tiene nada en esa posición.`
        : `${yo} rechaza lo que manda ${nombre(efecto.lider)}: en la posición ${efecto.posicion} tiene una entrada del mandato ${efecto.tiene} y ${nombre(efecto.lider)} dice que es del ${efecto.pedido}.`;
    case 'rechaza-al-lider-viejo':
      return `${yo} rechaza ${deSuMandato(mensaje)}. ${yo} ya va por el ${mandato}.`;
    case 'sabe-que-coincide': {
      if (efecto.posicion === 0) {
        return `${yo} recibe la respuesta de ${nombre(efecto.con)}. Cuando le escribió, ${yo} no tenía nada en su registro, así que no hay nada que comparar.`;
      }
      const sabe = `${yo} sabe que ${nombre(efecto.con)} tiene lo mismo que él hasta la posición ${efecto.posicion}.`;
      if (efecto.aplicadas.length === 0) return sabe;
      return `${sabe} Con eso ${uno(efecto.aplicadas) ? 'queda confirmada' : 'quedan confirmadas'} ${letras(efecto.aplicadas)}: ${yo} ${uno(efecto.aplicadas) ? 'la aplica' : 'las aplica'} ${aplicaYContesta(efecto.aplicadas, mandato)}`;
    }
    case 'retrocede':
      return `${yo} retrocede y le vuelve a mandar a ${nombre(efecto.con)} lo que hay desde la posición ${efecto.siguiente}.`;
    case 'desoye-el-rechazo':
      return efecto.coincide === null
        ? `${yo} no hace caso del rechazo de ${nombre(efecto.con)}: ya ha retrocedido hasta la posición ${efecto.siguiente}.`
        : `${yo} no hace caso del rechazo de ${nombre(efecto.con)}, que ya le había dicho que tenía lo mismo que él hasta la posición ${efecto.coincide}.`;
    case 'llega-tarde':
      return `${yo} recibe una respuesta de ${nombre(efecto.de)} que ya no le hace falta.`;
  }
}

function contarLoGuardado(
  { lider, borradas, nuevas, aplicadas }: Extract<Efecto, { tipo: 'guarda' }>,
  { a, carga }: MensajeContado,
): string {
  const yo = nombre(a);
  const frases: string[] = [];
  if (borradas.length > 0) {
    frases.push(
      `${yo} borra ${letras(borradas)}, que ${uno(borradas) ? 'choca' : 'chocan'} con lo que manda ${nombre(lider)}, y escribe ${letras(nuevas)}.`,
    );
  } else if (nuevas.length > 0) {
    frases.push(`${yo} apunta ${letras(nuevas)} en su registro.`);
  }
  if (aplicadas.length > 0) {
    frases.push(
      `${frases.length === 0 ? yo : 'También'} se entera de que ${letras(aplicadas)} ${uno(aplicadas) ? 'está confirmada y la aplica' : 'están confirmadas y las aplica'}.`,
    );
  }
  if (frases.length > 0) return frases.join(' ');
  const recibe = `${yo} recibe ${queEs(carga)} de ${nombre(lider)}`;
  if (carga.tipo !== 'entradas' || carga.entradas.length === 0) return `${recibe}.`;
  return `${recibe}, que ya ${uno(carga.entradas) ? 'la' : 'las'} tenía.`;
}

/** Quién no va a recibir lo que se acaba de mandar. El que lo manda no lo sabe, y por eso se dice aparte. */
function contarLoPerdido(yo: string, noLlegan: readonly NoLlega[], mandados: number): string {
  if (noLlegan.length === 0) return '';
  const frase = (porque: NoLlega['porque'], una: string, varias: string): readonly string[] => {
    const quienes = noLlegan.filter((perdido) => perdido.porque === porque).map(({ a }) => a);
    if (quienes.length === 0) return [];
    const aQuien = (() => {
      if (quienes.length === mandados && mandados > 1) return 'No le llega a ninguno';
      return uno(quienes) ? `A ${nombres(quienes)} no le llega` : `A ${nombres(quienes)} no les llega`;
    })();
    return [`${aQuien}, porque ${uno(quienes) ? una : varias}.`];
  };
  return [
    '',
    ...frase('cable-cortado', 'el cable está cortado', 'los cables están cortados'),
    ...frase('esta-apagado', 'está apagado', 'están apagados'),
    `${yo} no puede saberlo.`,
  ].join(' ');
}

function contarLlegada(suceso: Extract<SucesoDeRaft, { tipo: 'llega' }>): string {
  const [perdido] = suceso.noLlegan;
  return perdido === undefined
    ? contarLoRecibido(suceso)
    : `${contarLoRecibido(suceso)} A ${nombre(perdido.a)} no le llega ${queEs(perdido.carga)}, porque está apagado.`;
}

/** Solo pasa si se ha quitado una regla: con todas, en un mandato no hay dos líderes. */
const noEsElUnico = (quien: string, mandato: number): string =>
  `${quien} ve que no es el único líder del mandato ${mandato}, y deja de serlo.`;

function contarLoRecibido({
  mensaje,
  efecto,
  deja,
  mandatoAnterior,
  mandato,
}: Extract<SucesoDeRaft, { tipo: 'llega' }>): string {
  const yo = nombre(mensaje.a);
  const que = contarEfecto(efecto, mensaje, mandato);
  if (deja === null) return que;
  if (mandato === mandatoAnterior) {
    const { de, carga } = mensaje;
    const retira =
      deja === 'lider'
        ? noEsElUnico(yo, mandato)
        : `${yo} ve en ${queEs(carga)} de ${nombre(de)} que el mandato ${carga.mandato} ya tiene líder, y retira su candidatura.`;
    return esUnLatidoSinNovedad(efecto, carga) ? retira : `${retira} ${que}`;
  }
  const trae = `en ${queEs(mensaje.carga)} de ${nombre(mensaje.de)}`;
  if (deja === 'seguidor') {
    const sube = `${yo} pasa al mandato ${mandato} al recibir ${queEs(mensaje.carga)} de ${nombre(mensaje.de)}`;
    if (efecto.tipo === 'vota') return `${sube}, y le vota.`;
    return efecto.tipo === 'niega-el-voto'
      ? `${sube}, pero no le vota: el registro de ${nombre(mensaje.de)} va por detrás del suyo.`
      : `${sube}. ${que}`;
  }
  const retirada =
    deja === 'lider'
      ? `${yo} ve ${trae} que ya van por el mandato ${mandato}, y deja de ser líder.`
      : `${yo} ve ${trae} que ya van por el mandato ${mandato}, y retira su candidatura.`;
  return efecto.tipo === 'llega-tarde' ? retirada : `${retirada} ${que}`;
}

const esUnLatidoSinNovedad = (efecto: Efecto, carga: Carga): boolean =>
  efecto.tipo === 'guarda' &&
  efecto.aplicadas.length === 0 &&
  carga.tipo === 'entradas' &&
  carga.entradas.length === 0;

type Mandado = Pick<MensajeContado, 'a' | 'carga'>;

/** Todo lo que ha salido, llegue o no, por el orden de a quién va. */
const todoLoMandado = (mensajes: readonly Mandado[], noLlegan: readonly Mandado[]): readonly Mandado[] =>
  [...mensajes, ...noLlegan].toSorted((uno, otro) => (uno.a < otro.a ? -1 : 1));

const aQuienes = (mandados: readonly Mandado[]): string => nombres(mandados.map(({ a }) => a));

function contarLatido({
  lider,
  adelantado,
  mensajes,
  noLlegan,
}: Extract<SucesoDeRaft, { tipo: 'late' }>): string {
  const yo = nombre(lider);
  const antes = adelantado ? `El reloj de ${yo} se adelanta. ` : '';
  const mandados = todoLoMandado(mensajes, noLlegan);
  const perdido = contarLoPerdido(yo, noLlegan, mandados.length);
  const latido = `${antes}${yo} manda su latido a ${aQuienes(mandados)}.`;
  // A los que les puede faltar lo mismo se les nombra juntos.
  const queLleva = new Map<string, IdServidor[]>();
  for (const { a, carga } of mandados) {
    if (carga.tipo !== 'entradas' || carga.entradas.length === 0) continue;
    const suyas = letras(carga.entradas);
    queLleva.set(suyas, [...(queLleva.get(suyas) ?? []), a]);
  }
  if (queLleva.size === 0) return `${latido}${perdido}`;
  const faltan = [...queLleva].map(([suyas, quienes]) => `para ${nombres(quienes)}, ${suyas}`);
  return `${latido} Con él va lo que puede que les falte: ${faltan.join('; ')}.${perdido}`;
}

function contarCandidatura({
  servidor,
  mandato,
  repite,
  adelantado,
  gana,
  mensajes,
  noLlegan,
}: Extract<SucesoDeRaft, { tipo: 'se-presenta' }>): string {
  const yo = nombre(servidor);
  const causa = (() => {
    if (adelantado) return `El reloj de ${yo} se adelanta y le vence el plazo.`;
    return repite
      ? `A ${yo} se le acaba el plazo sin haber reunido una mayoría.`
      : `A ${yo} se le acaba el plazo sin noticias de un líder.`;
  })();
  const vota = `${causa} Pasa al mandato ${mandato} y se vota a sí mismo`;
  if (gana) return `${vota}. Como nadie exige una mayoría, con eso ya es líder.`;
  const mandados = todoLoMandado(mensajes, noLlegan);
  return `${vota}. Pide el voto a ${aQuienes(mandados)}.${contarLoPerdido(yo, noLlegan, mandados.length)}`;
}

function contarEleccion({
  candidato,
  mandato,
  intentos,
  votan,
  niegan,
  callan,
  necesita,
  gana,
  depuestos,
  retirados,
}: Extract<SucesoDeRaft, { tipo: 'eleccion' }>): string {
  const yo = nombre(candidato);
  const frases = [
    intentos === 1
      ? `${yo} se presenta para el mandato ${mandato}.`
      : `${yo} se presenta ${intentos} veces, hasta pasar del mandato de todos los que le oyen: llega al ${mandato}.`,
  ];
  if (votan.length > 0) frases.push(`${uno(votan) ? 'Le vota' : 'Le votan'} ${nombres(votan)}.`);
  for (const { de, motivo } of niegan) frases.push(`${porQueNoVota(motivo, nombre(de), yo)}.`);
  if (callan.length > 0) frases.push(`${nombres(callan)} no ${uno(callan) ? 'se entera' : 'se enteran'}.`);
  const total = votan.length + 1;
  frases.push(
    gana
      ? `Contando el suyo tiene ${cuantos(total, 'voto')} y es el nuevo líder.`
      : `Contando el suyo tiene ${cuantos(total, 'voto')}, y necesita ${necesita}.`,
  );
  if (depuestos.length > 0) {
    frases.push(`${nombres(depuestos)} ${uno(depuestos) ? 'deja' : 'dejan'} de ser líder.`);
  }
  if (retirados.length > 0) {
    frases.push(`${nombres(retirados)} ${uno(retirados) ? 'retira' : 'retiran'} su candidatura.`);
  }
  return frases.join(' ');
}

function contarCopia({
  lider,
  seguidor,
  mandato,
  entradas,
  resultado,
  deja,
  eraDelMismo,
  seRetiraPor,
}: Extract<SucesoDeRaft, { tipo: 'copia' }>): string {
  const [yo, otro] = [nombre(lider), nombre(seguidor)];
  const manda =
    entradas.length === 0
      ? `${yo} manda un latido a ${otro}.`
      : `${yo} manda a ${otro} ${uno(entradas) ? 'la entrada' : 'las entradas'} ${letras(entradas)}.`;
  const cae = (() => {
    if (deja === 'lider') {
      return eraDelMismo
        ? ` ${noEsElUnico(otro, mandato)}`
        : ` ${otro} ve el mandato ${mandato} y deja de ser líder.`;
    }
    if (deja === 'candidato')
      return ` ${otro} ve que el mandato ${mandato} ya tiene líder, y retira su candidatura.`;
    return '';
  })();
  const seRetira =
    seRetiraPor === null
      ? null
      : `${yo} ve en la respuesta que ${otro} va por el mandato ${seRetiraPor}, y deja de ser líder.`;
  switch (resultado.tipo) {
    case 'lider-viejo':
      return `${manda} ${otro} lo rechaza, porque ya va por el mandato ${resultado.mandato}. ${yo} deja de ser líder.`;
    case 'no-casa': {
      const { posicion, pedido, tiene } = resultado;
      const porque =
        tiene === null
          ? `no tiene nada en la posición ${posicion}`
          : `en la posición ${posicion} tiene una entrada del mandato ${tiene}, y ${yo} dice que es del ${pedido}`;
      return `${manda}${cae} ${otro} lo rechaza: ${porque}. ${seRetira ?? `${yo} probará con una posición menos.`}`;
    }
    case 'guarda': {
      const { borradas, nuevas, enElSeguidor, enElLider } = resultado;
      const frases = [`${manda}${cae}`];
      if (borradas.length > 0) frases.push(`${otro} borra ${letras(borradas)} y escribe ${letras(nuevas)}.`);
      else if (nuevas.length > 0) frases.push(`${otro} apunta ${letras(nuevas)} en su registro.`);
      else if (resultado.coinciden > 0) {
        frases.push(`Los dos registros coinciden hasta la posición ${resultado.coinciden}.`);
      } else frases.push(`${yo} no tiene nada en su registro, y no hay nada que comparar.`);
      if (enElLider.length > 0) {
        frases.push(
          `${yo} da por ${uno(enElLider) ? 'confirmada' : 'confirmadas'} ${letras(enElLider)} ${aplicaYContesta(enElLider, mandato)}`,
        );
      }
      if (enElSeguidor.length > 0) {
        frases.push(
          `${otro} se entera de que ${letras(enElSeguidor)} ${uno(enElSeguidor) ? 'está confirmada y la aplica' : 'están confirmadas y las aplica'}.`,
        );
      }
      if (seRetira !== null) frases.push(seRetira);
      return frases.join(' ');
    }
  }
}

const NO_PROCEDE: Readonly<Record<MotivoDeRechazo, (quien: string) => string>> = {
  'no-esta': (quien) => `En esta escena no hay ningún ${quien}`,
  'esta-apagado': (quien) => `${quien} está apagado y no puede hacer nada`,
  'esta-encendido': (quien) => `${quien} ya está encendido`,
  'no-es-lider': (quien) => `${quien} no es el líder, y solo el líder apunta órdenes nuevas`,
  'ya-es-lider': (quien) => `${quien} ya se tiene por líder y no se presenta`,
  'es-el-mismo': (quien) => `${quien} no puede mandarse mensajes a sí mismo`,
  'no-llega': (quien) => `No se puede llegar a ${quien}: está apagado o tiene el cable cortado`,
  'no-hay-cable': () => 'Ahí no hay ningún cable que cortar',
  'ya-esta-cortado': () => 'Ese cable ya estaba cortado',
  'no-esta-cortado': () => 'No hay ningún cable que arreglar',
  'no-esta-de-camino': () => 'Ese mensaje ya no está de camino',
  'no-hay-reloj': () => 'En esta escena no hay reloj, y nada ocurre por sí solo',
  'retraso-imposible': () => 'El retraso tiene que ser un número entero de milisegundos mayor que cero',
  'va-por-mensajes': () => 'En esta escena los mensajes van de uno en uno',
  'no-queda-nada': () => 'No hay nada en marcha: todos están apagados',
};

function contarEncendido({
  servidor,
  disco,
  mandato,
  entradas,
  olvidaElVoto,
  olvidaElRegistro,
}: Extract<SucesoDeRaft, { tipo: 'se-enciende' }>): string {
  const yo = nombre(servidor);
  if (disco === 'vacio') {
    return `${yo} se enciende con el disco vacío. No recuerda ni a quién votó ni lo que tenía apuntado.`;
  }
  const encuentra = `${yo} se enciende y lee su disco: mandato ${mandato} y ${cuantos(entradas, 'entrada')}.`;
  if (olvidaElVoto && olvidaElRegistro) return `${encuentra} No había guardado ni el voto ni el registro.`;
  if (olvidaElVoto) return `${encuentra} No había guardado el mandato ni a quién votó.`;
  return olvidaElRegistro ? `${encuentra} No había guardado el registro.` : encuentra;
}

export function contar(suceso: SucesoDeRaft): string {
  switch (suceso.tipo) {
    case 'se-presenta':
      return contarCandidatura(suceso);
    case 'late':
      return contarLatido(suceso);
    case 'llega':
      return contarLlegada(suceso);
    case 'no-hay-nadie': {
      const { a, de, carga } = suceso.mensaje;
      const llega = enPlural(carga) ? 'llegan' : 'llega';
      return `${nombre(a)} está apagado cuando le ${llega} ${queEs(carga)} de ${nombre(de)}.`;
    }
    case 'se-pierde': {
      const { a, de, carga } = suceso.mensaje;
      return `Se ${enPlural(carga) ? 'pierden' : 'pierde'} por el camino ${queEs(carga)} de ${nombre(de)} a ${nombre(a)}.`;
    }
    case 'se-retrasa': {
      const { a, de, carga } = suceso.mensaje;
      return `${mayuscula(queEs(carga))} de ${nombre(de)} a ${nombre(a)} ${enPlural(carga) ? 'llegarán' : 'llegará'} ${numero(suceso.ms)} ms más tarde.`;
    }
    case 'se-duplica': {
      const { a, de, carga } = suceso.mensaje;
      return `${mayuscula(queEs(carga))} de ${nombre(de)} a ${nombre(a)} ${enPlural(carga) ? 'van' : 'va'} ahora por duplicado.`;
    }
    case 'apunta': {
      const { lider, orden, posicion, aplicadas, mensajes, noLlegan } = suceso;
      const mandados = todoLoMandado(mensajes, noLlegan);
      const yo = nombre(lider);
      const letra = letraDe(orden);
      const apunta = `Un cliente pide ${letra}. ${yo} la apunta en la posición ${posicion} de su registro`;
      const reparte =
        mandados.length === 0
          ? `${apunta}. De momento solo la tiene él.`
          : `${apunta} y la manda a ${aQuienes(mandados)}.${contarLoPerdido(yo, noLlegan, mandados.length)}`;
      return aplicadas.length === 0
        ? reparte
        : `${reparte} Como nadie exige una mayoría, la da ya por confirmada.`;
    }
    case 'se-apaga':
      return suceso.papel === 'lider'
        ? `${nombre(suceso.servidor)}, el líder del mandato ${suceso.mandato}, se apaga.`
        : `${nombre(suceso.servidor)} se apaga.`;
    case 'se-enciende':
      return contarEncendido(suceso);
    case 'se-cortan': {
      const { cables, lados, perdidos } = suceso;
      const corte = (() => {
        if (lados !== null) {
          return `La red se parte en dos: ${nombres(lados[0])} a un lado y ${nombres(lados[1])} al otro.`;
        }
        return uno(cables)
          ? `Se corta el cable entre ${enumerar(cables.flatMap((cable) => cable.toUpperCase().split('-')))}.`
          : `Se cortan ${cuantos(cables.length, 'cable')}.`;
      })();
      if (perdidos.length === 0) return corte;
      return `${corte} Se ${uno(perdidos) ? 'pierde' : 'pierden'} ${cuantos(perdidos.length, 'mensaje')} que ${uno(perdidos) ? 'iba' : 'iban'} por ahí.`;
    }
    case 'se-reparan':
      if (uno(suceso.cables)) {
        return `Se arregla el cable entre ${enumerar(suceso.cables.flatMap((cable) => cable.toUpperCase().split('-')))}.`;
      }
      return suceso.enteros
        ? 'Se arreglan todos los cables.'
        : `Se arreglan ${cuantos(suceso.cables.length, 'cable')}.`;
    case 'eleccion':
      return contarEleccion(suceso);
    case 'copia':
      return contarCopia(suceso);
    case 'rutina': {
      const { atendidos, repetidos, callados } = suceso;
      const frases: string[] = [];
      if (atendidos.length > 0) {
        frases.push(
          uno(atendidos)
            ? `${nombres(atendidos)} recibe el latido y vuelve a poner en marcha su plazo.`
            : `${nombres(atendidos)} reciben el latido y vuelven a poner en marcha su plazo.`,
        );
      }
      if (repetidos.length > 0) {
        frases.push(
          `${nombres(repetidos)} ${uno(repetidos) ? 'recibe' : 'reciben'} otra vez algo que ya ${uno(repetidos) ? 'tenía' : 'tenían'}.`,
        );
      }
      if (callados.length > 0) {
        frases.push(
          `${nombres(callados)} no ${uno(callados) ? 'contesta: está apagado' : 'contestan: están apagados'}.`,
        );
      }
      return frases.join(' ');
    }
    case 'silencio':
      return 'Pasa el tiempo y no cambia nada.';
    case 'no-procede':
      return `${NO_PROCEDE[suceso.motivo](suceso.servidor === null ? 'Ese servidor' : nombre(suceso.servidor))}.`;
  }
}

const mayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

const mensajes = (lista: readonly MensajeContado[]): readonly string[] =>
  lista.filter(({ fugaz }) => fugaz !== true).map(({ id }) => idDeMensaje(id));

/** Si entre lo que confirma un líder hay algo que le han pedido a él. */
const contestaPor = (aplicadas: readonly Entrada[], mandato: number): boolean =>
  aplicadas.some((entrada) => entrada.mandato === mandato);

/** Las piezas que cambian siempre con cada suceso. Las que solo cambian a veces no se citan. */
function afectadas(suceso: SucesoDeRaft): readonly string[] {
  switch (suceso.tipo) {
    case 'se-presenta':
      return [suceso.servidor, ...mensajes(suceso.mensajes)];
    case 'late':
      return mensajes(suceso.mensajes);
    case 'llega': {
      const { mensaje, efecto, deja, mandatoAnterior, mandato, contesta } = suceso;
      const quien = mensaje.a;
      const cambia = deja !== null || mandato !== mandatoAnterior || efecto.tipo === 'cuenta-un-voto';
      const { carga } = mensaje;
      return [
        ...mensajes([mensaje]),
        ...(contesta === null ? [] : [idDeMensaje(contesta)]),
        ...(cambia ? [quien] : []),
        ...(efecto.tipo === 'guarda' && carga.tipo === 'entradas' && efecto.nuevas.length > 0
          ? [idDeEntrada(quien, efecto.desde + carga.entradas.length - 1)]
          : []),
        ...((efecto.tipo === 'guarda' || efecto.tipo === 'sabe-que-coincide') && efecto.aplicadas.length > 0
          ? [`${quien}-letrero`]
          : []),
        ...(efecto.tipo === 'sabe-que-coincide' && contestaPor(efecto.aplicadas, mandato) ? ['cliente'] : []),
      ];
    }
    case 'no-hay-nadie':
    case 'se-pierde':
      return mensajes([suceso.mensaje]);
    case 'se-retrasa':
      return [idDeMensaje(suceso.mensaje.id)];
    case 'se-duplica':
      return [idDeMensaje(suceso.copia)];
    case 'apunta':
      return ['cliente', `${suceso.lider}-entrada-${suceso.posicion}`, ...mensajes(suceso.mensajes)];
    case 'se-apaga':
      return suceso.vuelve ? [] : [suceso.servidor];
    case 'se-enciende':
      return suceso.cambian;
    case 'se-cortan':
      return [...suceso.cables.map(idDeCable), ...mensajes(suceso.perdidos)];
    case 'se-reparan':
      return suceso.cables.map(idDeCable);
    case 'eleccion':
      return [suceso.candidato, ...suceso.depuestos, ...suceso.retirados];
    case 'copia': {
      const { lider, seguidor, mandato, resultado, deja, seRetiraPor } = suceso;
      const papeles = [...(deja === null ? [] : [seguidor]), ...(seRetiraPor === null ? [] : [lider])];
      if (resultado.tipo !== 'guarda') return papeles;
      const { nuevas, coinciden, enElSeguidor, enElLider } = resultado;
      return [
        ...papeles,
        ...(nuevas.length > 0 && coinciden > 0 ? [idDeEntrada(seguidor, coinciden)] : []),
        ...(enElSeguidor.length > 0 ? [`${seguidor}-letrero`] : []),
        ...(enElLider.length > 0 ? [`${lider}-letrero`] : []),
        ...(contestaPor(enElLider, mandato) ? ['cliente'] : []),
      ];
    }
    case 'rutina':
    case 'silencio':
    case 'no-procede':
      return [];
  }
}

export function narrarSuceso(suceso: SucesoDeRaft): Narracion {
  const piezas = afectadas(suceso);
  return { texto: contar(suceso), ...(piezas.length === 0 ? {} : { piezas }) };
}

/** Lo principal de un suceso, en pocas palabras y sin punto. */
function rotular(suceso: SucesoDeRaft | undefined): string {
  if (suceso === undefined) return 'Sigue la escena';
  if (suceso.tipo === 'se-presenta') {
    return `${nombre(suceso.servidor)} se presenta para el mandato ${suceso.mandato}`;
  }
  if (suceso.tipo === 'late') return `${nombre(suceso.lider)} manda su latido`;
  if (suceso.tipo === 'llega') {
    const { a, de, carga } = suceso.mensaje;
    return `${nombre(a)} recibe ${queEs(carga)} de ${nombre(de)}`;
  }
  if (suceso.tipo === 'apunta')
    return `${nombre(suceso.lider)} recibe de un cliente la orden ${letraDe(suceso.orden)}`;
  return contar(suceso).replace(/\.$/u, '');
}

export function describirAccion(
  accion: AccionDeRaft,
  estado: EstadoDeRaft,
  reducir: (estado: EstadoDeRaft, accion: AccionDeRaft) => Transicion<EstadoDeRaft, SucesoDeRaft>,
): string {
  const mensaje =
    'mensaje' in accion ? estado.red.mensajes.find(({ id }) => id === accion.mensaje) : undefined;
  const parecidos = estado.red.mensajes.filter(
    ({ de, a, carga }) => de === mensaje?.de && a === mensaje.a && queEs(carga) === queEs(mensaje.carga),
  );
  // Si van dos iguales por el mismo cable, se dice además su número.
  const suNumero =
    mensaje !== undefined && parecidos.length > 1 ? `, mensaje ${numeroDeMensaje(mensaje.id)}` : '';
  const cual =
    mensaje === undefined
      ? 'un mensaje que ya no está de camino'
      : `${queEs(mensaje.carga)} de ${nombre(mensaje.de)} a ${nombre(mensaje.a)}${suNumero}`;
  switch (accion.tipo) {
    case 'seguir': {
      const { sucesos } = reducir(estado, accion);
      return rotular(sucesos.find(({ tipo }) => tipo !== 'rutina'));
    }
    case 'entregar':
      return mensaje === undefined
        ? `Entregar ${cual}`
        : `${enPlural(mensaje.carga) ? 'Llegan' : 'Llega'} a ${nombre(mensaje.a)} ${queEs(mensaje.carga)} de ${nombre(mensaje.de)}${suNumero}`;
    case 'retrasar':
      return `Retrasar ${Number.isFinite(accion.ms) ? `${numero(accion.ms)} ms ` : ''}${cual}`;
    case 'perder':
      return `Perder ${cual}`;
    case 'duplicar':
      return `Duplicar ${cual}`;
    case 'cortar':
      return `Cortar el cable entre ${nombre(accion.uno)} y ${nombre(accion.otro)}`;
    case 'reparar':
      return `Arreglar el cable entre ${nombre(accion.uno)} y ${nombre(accion.otro)}`;
    case 'partir':
      return `Separar ${accion.lado.length === 0 ? 'la red' : `${nombres(accion.lado)} de los demás`}`;
    case 'reparar-todo':
      return 'Arreglar todos los cables';
    case 'apagar':
      return `Apagar ${nombre(accion.servidor)}`;
    case 'encender':
      return `Encender ${nombre(accion.servidor)}${accion.disco === 'vacio' ? ' con el disco vacío' : ''}`;
    case 'reiniciar':
      return `Reiniciar ${nombre(accion.servidor)}${accion.disco === 'vacio' ? ' con el disco vacío' : ''}`;
    case 'adelantar':
      return buscarServidor(estado, accion.servidor)?.papel === 'lider'
        ? `Adelantar el latido de ${nombre(accion.servidor)}`
        : `Adelantar el reloj de ${nombre(accion.servidor)} hasta que venza su plazo`;
    case 'pedir':
      return `${nombre(accion.servidor)} recibe de un cliente la orden ${letraDe(estado.ordenes)}`;
    case 'convocar':
      return accion.alcanza.length === 0
        ? `${nombre(accion.servidor)} se presenta y no se entera nadie`
        : `${nombre(accion.servidor)} se presenta y pide el voto a ${nombres(accion.alcanza)}`;
    case 'copiar':
      return `${nombre(accion.de)} manda a ${nombre(accion.a)} lo que le falta`;
  }
}
