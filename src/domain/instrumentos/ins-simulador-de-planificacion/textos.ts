/** Lo que se lee del simulador: cada paso, antes y después de darlo. */
import { escritor } from '#dominio/texto/numeros.ts';
import { COLA_ALTA, leToca, listos } from './maquina.ts';
import type { Accion, Eleccion, Estado, Politica, Suceso, Tramo } from './maquina.ts';

export const conComa = escritor({ maximumFractionDigits: 1 });

export const enMs = (numero: number): string => `${conComa(numero)} ms`;

export const NOMBRES: Readonly<Record<Politica, string>> = {
  fifo: 'Por orden de llegada',
  sjf: 'El más corto primero',
  stcf: 'Al que menos le quede',
  turnos: 'Por turnos',
  mlfq: 'Varias colas que aprenden',
  loteria: 'Por sorteo',
  pasos: 'Por pasos',
  'a-mano': 'Eliges tú',
};

/** La regla, como se lee al lado de la cola. */
export const REGLAS: Readonly<Record<Politica, string>> = {
  fifo: 'va el primero',
  sjf: 'va el más corto',
  stcf: 'va al que menos le queda',
  turnos: 'va el primero',
  mlfq: 'va el primero de la más alta',
  loteria: 'se sortea un billete',
  pasos: 'va el del recuento más bajo',
  'a-mano': 'eliges tú',
};

/** Por qué le toca a ese y no a otro. */
function porQue(estado: Estado, nombre: string): string {
  const candidatos = listos(estado);
  if (candidatos.length === 1) return 'porque no hay nadie más';
  const elegido = candidatos.find((trabajo) => trabajo.nombre === nombre);
  switch (estado.reglas.politica) {
    case 'fifo':
    case 'turnos':
      return 'porque es el primero de la cola';
    case 'sjf':
      return 'porque es el más corto de los que hay';
    case 'stcf':
      return 'porque es al que menos le queda';
    case 'mlfq':
      return `porque es el primero de la cola ${elegido?.nivel ?? COLA_ALTA}`;
    case 'loteria':
      return 'porque ha salido uno de sus billetes';
    case 'pasos':
      return 'porque lleva el recuento más bajo';
    case 'a-mano':
      return 'porque lo has elegido tú';
  }
}

const lista = new Intl.ListFormat('es', { type: 'conjunction' });

/** Lo que mira la política en cada candidato. Vacío si solo mira el orden de la cola. */
export function loQueMira(politica: Politica, medida: number): string {
  switch (politica) {
    case 'fifo':
    case 'turnos':
    case 'a-mano':
      return '';
    case 'sjf':
    case 'stcf':
      return enMs(medida);
    case 'mlfq':
      return `cola ${String(medida)}`;
    case 'pasos':
    case 'loteria':
      return conComa(medida);
  }
}

/** Lo que se dice del primero de la lista, para que los números de los demás se entiendan. */
const DE_QUE_HABLA: Readonly<Partial<Record<Politica, (medida: string) => string>>> = {
  sjf: (medida) => `dura ${medida}`,
  stcf: (medida) => `le quedan ${medida}`,
  pasos: (medida) => `va por ${medida}`,
  loteria: (medida) => `${medida} ${medida === '1' ? 'billete' : 'billetes'}`,
};

/** «A (le quedan 40 ms) y C (6 ms)». */
const conMedidas = (politica: Politica, { candidatos }: Eleccion): string =>
  lista.format(
    candidatos.map(({ nombre, medida }, lugar) => {
      const escrita = loQueMira(politica, medida);
      return `${nombre} (${lugar === 0 ? (DE_QUE_HABLA[politica]?.(escrita) ?? escrita) : escrita})`;
    }),
  );

/** Quién más tenía lo mismo que el elegido, si alguien lo tenía. */
function empatados(quien: string, { candidatos }: Eleccion): string | null {
  const suya = candidatos.find(({ nombre }) => nombre === quien)?.medida;
  const iguales = candidatos.filter(({ nombre, medida }) => nombre !== quien && medida === suya);
  return iguales.length === 0 ? null : lista.format(iguales.map(({ nombre }) => nombre));
}

/** Quién podía correr en un momento dado y por qué fue uno y no otro. */
export function porQueFue(politica: Politica, quien: string, eleccion: Eleccion, otraVez = false): string {
  const { cuando, candidatos, nivel } = eleccion;
  const en = `En el ${String(cuando)}`;
  if (candidatos.length <= 1) return `${en} solo podía correr ${quien}.`;
  const nombres = lista.format(candidatos.map(({ nombre }) => nombre));
  const entro = `Entró ${otraVez ? 'otra vez ' : ''}${quien}`;
  const iguales = empatados(quien, eleccion);
  const porque = (ventaja: string): string =>
    iguales === null ? ventaja : `que empataba con ${iguales} y estaba antes en la cola`;
  switch (politica) {
    case 'fifo':
      return `${en} esperaban ${nombres}, en ese orden. ${entro}, el primero.`;
    case 'turnos':
      return `${en} la cola era ${nombres}. ${entro}, el primero.`;
    case 'a-mano':
      return `${en} podían correr ${nombres}. Elegiste ${quien}.`;
    case 'sjf':
      return `${en} podían correr ${conMedidas(politica, eleccion)}. ${entro}, ${porque('el más corto')}.`;
    case 'stcf':
      return `${en} podían correr ${conMedidas(politica, eleccion)}. ${entro}, ${porque('al que menos le quedaba')}.`;
    case 'pasos':
      return `${en} podían correr ${conMedidas(politica, eleccion)}. ${entro}, ${porque('el que menos llevaba')}.`;
    case 'loteria':
      return `${en} entraban en el sorteo ${conMedidas(politica, eleccion)}. Salió ${otraVez ? 'otra vez ' : ''}uno de los de ${quien}.`;
    case 'mlfq':
      return candidatos.every(({ medida }) => medida === nivel)
        ? `${en} la cola ${String(nivel)} era ${nombres}. ${entro}, el primero.`
        : `${en} podían correr ${conMedidas(politica, eleccion)}. ${entro}, el primero de la cola más alta con alguien dentro.`;
  }
}

const cambiosDeCola = (elecciones: readonly Eleccion[]): readonly Eleccion[] =>
  elecciones.filter(({ nivel }, lugar) => lugar > 0 && nivel !== elecciones[lugar - 1]?.nivel);

const enMayuscula = (frase: string): string => `${frase.charAt(0).toUpperCase()}${frase.slice(1)}`;

/** Las colas por las que ha pasado mientras seguía corriendo: «En el 10 pasó a la cola 1 y en el 20, a la 0». */
function pasoPorLasColas(cambios: readonly Eleccion[]): string {
  if (cambios.length === 0) return '';
  const partes = cambios.map(({ cuando, nivel }, lugar) =>
    lugar === 0
      ? `en el ${String(cuando)} pasó a la cola ${String(nivel)}`
      : `en el ${String(cuando)}, a la ${String(nivel)}`,
  );
  // Desde la segunda, cada parte lleva ya su coma: si hay más de dos, se separan con punto y coma.
  const frase =
    partes.length < 3 ? partes.join(' y ') : `${partes.slice(0, -1).join('; ')}, y ${partes.at(-1) ?? ''}`;
  return ` ${enMayuscula(frase)}.`;
}

/** Por qué ha sido suyo un trozo de tiempo, y si se volvió a mirar mientras tanto. */
export function porQueEsSuyo(politica: Politica, quien: string, { elecciones = [] }: Tramo): string {
  const [primera, ...otras] = elecciones;
  if (primera === undefined) return '';
  const cambios = politica === 'mlfq' ? cambiosDeCola(elecciones) : [];
  const alPrincipio = `${porQueFue(politica, quien, primera)}${pasoPorLasColas(cambios)}`;
  const conRivales = otras.filter(({ candidatos }) => candidatos.length > 1);
  const ultima = conRivales.at(-1);
  if (ultima === undefined) return alPrincipio;
  const veces = conRivales.length === 1 ? '' : ` ${String(conRivales.length)} veces`;
  const seRepite = `se volvió a ${politica === 'loteria' ? 'sortear' : 'mirar'}${veces}`;
  // Si se miró al cambiar de cola, no fue luego: fue entonces.
  const aLaVez = cambios.at(-1)?.cuando === ultima.cuando;
  const cuandoFue = aLaVez ? enMayuscula(seRepite) : `Luego ${seRepite}`;
  return `${alPrincipio} ${cuandoFue}. ${porQueFue(politica, quien, ultima, true)}`;
}

export function describir({ elige }: Accion, estado: Estado): string {
  if (elige === null) return 'El procesador se queda parado hasta que llegue alguien';
  return listos(estado).some(({ nombre }) => nombre === elige)
    ? `Corre ${elige}, ${porQue(estado, elige)}`
    : `Correría ${elige}, que no está en la cola`;
}

function final(suceso: Extract<Suceso, { tipo: 'corre' }>): string {
  switch (suceso.motivo) {
    case 'acaba':
      return ' y termina';
    case 'espera':
      return ` y suelta el procesador para esperar ${enMs(suceso.cuanto)} al disco`;
    case 'retiene':
      return ` y espera ${enMs(suceso.cuanto)} al disco sin soltar el procesador`;
    case 'turno':
      return ' y se le acaba el turno';
    case 'baja':
      return ` y agota su cupo, así que baja a la cola ${suceso.cuanto}`;
    case 'mira':
      return '';
  }
}

export function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'corre': {
      const cambio = suceso.cambio === 0 ? '' : `Cambiar de trabajo cuesta ${enMs(suceso.cambio)}. `;
      return `${cambio}${suceso.quien} corre del ${suceso.desde} al ${suceso.hasta}${final(suceso)}.`;
    }
    case 'parado':
      return `El procesador está parado del ${suceso.desde} al ${suceso.hasta}, porque no hay nadie listo.`;
    case 'llega':
      return `En el ${suceso.cuando} llega ${suceso.quien}.`;
    case 'vuelve':
      return `En el ${suceso.cuando} contesta el disco, y ${suceso.quien} vuelve a la cola.`;
    case 'impulso':
      return `En el ${suceso.cuando} suben todos a la cola ${COLA_ALTA}.`;
    case 'no-le-toca':
      if (suceso.leToca !== null)
        return suceso.quien === null
          ? `El procesador no se puede quedar parado, porque ${suceso.leToca} está en la cola.`
          : `No es el turno de ${suceso.quien}. El siguiente es ${suceso.leToca}.`;
      return suceso.quien === null
        ? 'Ya han terminado todos.'
        : `${suceso.quien} no está en la cola, y no hay nadie más.`;
  }
}

export const quienSigue = (estado: Estado): string => {
  const toca = leToca(estado);
  return toca === undefined ? 'nadie' : toca.nombre;
};
