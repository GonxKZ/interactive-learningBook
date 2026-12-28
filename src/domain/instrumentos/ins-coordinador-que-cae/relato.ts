/** Lo que se cuenta de cada cosa que pasa entre las tres ciudades. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { esFinal } from './motor.ts';
import type { Accion, Estado, Lugar, Resultado, Suceso } from './motor.ts';

export const NOMBRES: Readonly<Record<Lugar, string>> = {
  madrid: 'Madrid',
  bogota: 'Bogotá',
  francfort: 'Fráncfort',
};
const enumerar = (lugares: readonly Lugar[]): string => lugares.map((lugar) => NOMBRES[lugar]).join(' y ');
const queHacer = (decision: Resultado): string => (decision === 'confirmada' ? 'confirmar' : 'abortar');

/** Lo que le pasa a una ciudad por sí solo, y no porque el lector toque algo. */
type EnMarcha = Extract<Suceso, { donde: Lugar }>;
const estaEnMarcha = (suceso: Suceso): suceso is EnMarcha => 'donde' in suceso;

/** Solo ha estado en duda quien ya había dicho que sí. */
function seEntera({ donde, estaba, llevaba }: EnMarcha, como: Resultado, porQuien = ''): string {
  const seSuelta = `${NOMBRES[donde]} se entera${porQuien} de que está ${como} y suelta los cerrojos.`;
  return estaba === 'preparada' ? `${seSuelta} Ha estado ${String(llevaba)} ms en duda.` : seSuelta;
}

function voto(suceso: Extract<EnMarcha, { tipo: 'voto' }>): string {
  const { de, si, perdido, yaDecidido, faltan } = suceso;
  const cual = `el ${si ? 'sí' : 'no'} de ${NOMBRES[de]}`;
  if (perdido) return `${cual.replace(/^e/u, 'E')} llega a Madrid, que está apagada. No lo lee nadie.`;
  const llega = `A Madrid le llega ${cual}`;
  if (yaDecidido !== null) return `${llega}, y ya está decidido ${queHacer(yaDecidido)}.`;
  if (!si) return `${llega}. Con uno basta, así que decide abortar y lo escribe.`;
  return faltan.length === 0
    ? `${llega}. Están los tres, así que decide confirmar y lo escribe.`
    : `${llega}. Falta el de ${enumerar(faltan)}.`;
}

function consulta(suceso: Extract<EnMarcha, { tipo: 'consulta' }>): string {
  const { donde, de, sabe, estaba } = suceso;
  const [quien, otra] = [NOMBRES[donde], NOMBRES[de]];
  if (esFinal(estaba)) return `${quien} ya sabía cómo había acabado.`;
  if (esFinal(sabe)) return seEntera(suceso, sabe, ` por ${otra}`);
  return `${quien} se entera de que ${otra} también votó que sí. Sigue sin saber qué se decidió.`;
}

function enMarcha(suceso: EnMarcha): string {
  const { donde, estaba, puede } = suceso;
  const quien = NOMBRES[donde];
  switch (suceso.tipo) {
    case 'empieza':
      return 'Madrid pregunta a las otras dos si pueden, y se prepara ella también.';
    case 'pregunta':
      if (esFinal(estaba)) return `A ${quien} le llega la pregunta, y ya la había abortado.`;
      return puede
        ? `A ${quien} le llega la pregunta. Puede, y empieza a escribirlo en su disco.`
        : `A ${quien} le llega la pregunta. No puede, así que la aborta y manda un no.`;
    case 'guarda-si':
      if (donde === 'madrid') return 'Madrid tiene su sí en el disco.';
      return esFinal(estaba)
        ? `${quien} ya la había abortado, y no manda su sí.`
        : `${quien} lo tiene en el disco y manda su sí. Desde ahora no se puede echar atrás.`;
    case 'voto':
      return voto(suceso);
    case 'guarda-decision':
      return 'La decisión está en el disco de Madrid, y sale el aviso.';
    case 'aviso':
      return esFinal(estaba)
        ? `A ${quien} le llega el aviso, y ya lo sabía.`
        : seEntera(suceso, suceso.decision);
    case 'consulta':
      return consulta(suceso);
  }
}

function texto(suceso: Suceso): string {
  if (estaEnMarcha(suceso)) return enMarcha(suceso);
  switch (suceso.tipo) {
    case 'se-apaga':
      if (suceso.seSabe) return 'Madrid se apaga, y ya no importa: las tres saben cómo ha acabado.';
      return suceso.enSuDisco === null
        ? 'Madrid se apaga. En su disco no hay ninguna decisión, y las otras dos no lo saben.'
        : 'Madrid se apaga. La decisión ya está en su disco, y el aviso va de camino.';
    case 'se-enciende':
      return suceso.enSuDisco === null
        ? 'Madrid se enciende y mira su disco. No hay ninguna decisión, así que decide abortar.'
        : `Madrid se enciende y mira su disco. Pone que había que ${queHacer(suceso.enSuDisco)}, y vuelve a avisar.`;
    case 'se-preguntan': {
      const [una] = suceso.abortan;
      const cuentan = 'Bogotá y Fráncfort se cuentan lo que saben.';
      if (una === undefined) return cuentan;
      return suceso.abortan.length === 1
        ? `${cuentan} ${NOMBRES[una]} no ha votado todavía, así que la aborta.`
        : `${cuentan} Ninguna ha votado todavía, así que la abortan.`;
    }
    case 'no-procede':
      return 'Ahora no se puede.';
  }
}

function aQuienes(suceso: Suceso): readonly IdPieza[] {
  if (estaEnMarcha(suceso)) return suceso.donde === 'madrid' ? ['madrid', 'disco'] : [suceso.donde];
  switch (suceso.tipo) {
    case 'se-apaga':
    case 'se-enciende':
      return ['madrid', 'disco'];
    case 'se-preguntan':
      return ['bogota', 'francfort'];
    case 'no-procede':
      return ['madrid'];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: texto(suceso), piezas: aQuienes(suceso) });

export function describir({ tipo }: Accion, { pendientes }: Estado): string {
  switch (tipo) {
    case 'seguir': {
      const [proxima] = pendientes;
      return proxima === undefined
        ? 'No queda nada en marcha'
        : `Seguir hasta el milisegundo ${String(proxima.cuando)}`;
    }
    case 'apagar':
      return 'Apagar Madrid';
    case 'preguntar':
      return 'Que Bogotá y Fráncfort se pregunten';
    case 'encender':
      return 'Encender Madrid';
  }
}
