/** Por qué falla cada cosa, dicho con las líneas y los nombres del programa. */
import { codigo, juntar } from '../comun/lenguaje.ts';
import { SIN_NOMBRE } from './analisis.ts';
import type { Banda, Fallo } from './tipos.ts';

export const nombreDeError = (cual: Fallo['codigo']): string => cual ?? 'error sin código';

/** «líneas 2 a 4», «línea 2». */
export const alcance = (desde: number, hasta: number): string =>
  desde === hasta ? `solo en la línea ${desde}` : `líneas ${desde} a ${hasta}`;

export const comoSeDice = (sitio: string | null): string =>
  sitio === null || sitio === SIN_NOMBRE ? SIN_NOMBRE : codigo(sitio);

export const quienes = (lleva: Banda['lleva']): string => juntar(lleva.map(({ nombre }) => codigo(nombre)));

/** Hasta dónde hace falta un préstamo: una línea, o más allá de la función. */
const hastaDonde = ({ hasta, desde, paraSiempre, lleva, hastaLaLlave }: Banda): string => {
  if (paraSiempre) return 'tiene que durar más que la función';
  if (hasta === desde) return 'no acaba hasta el final de la línea';
  if (lleva.length === 0) return `hace falta hasta la línea ${hasta}`;
  if (hastaLaLlave) return `no acaba hasta la llave de la línea ${hasta}`;
  return `${quienes(lleva)} ${lleva.length === 1 ? 'lo usa' : 'lo usan'} hasta la línea ${hasta}`;
};

export function queEsLaBanda(banda: Banda, sigue: boolean): string {
  const { exclusivo, lleva, hasta, desde, paraSiempre, reservado, hastaLaLlave } = banda;
  if (reservado)
    return 'Mientras se preparan los argumentos solo está reservado, y lo prestado se puede leer. Al entrar en la función pasa a ser exclusivo.';
  const trato = exclusivo
    ? 'Quien lo tiene puede cambiar lo prestado, y por eso no puede mirarlo nadie más.'
    : 'Quien lo tiene solo puede leer, y puede haber otros leyendo a la vez.';
  const quien =
    lleva.length === 0 ? '' : ` ${lleva.length === 1 ? 'Lo lleva' : 'Lo llevan'} ${quienes(lleva)}.`;
  if (paraSiempre) return `${trato}${quien} La firma de la función pide que dure más que ella.`;
  if (sigue)
    return `${trato}${quien} Todavía no se ha llegado a ${hastaLaLlave ? 'su llave' : 'su último uso'}.`;
  return hasta === desde
    ? `${trato} Nace y acaba en la misma línea.`
    : `${trato}${quien} Acaba en la línea ${hasta}, que es ${hastaLaLlave ? 'donde se cierra su bloque' : 'la última en la que hace falta'}.`;
}

/** «la línea 4», «la línea 4, en la 6 o en la 8»: cada una es un camino. */
const enCadaCamino = (lineas: readonly number[]): string =>
  `la línea ${lineas.join(', en la ').replace(/, (?=[^,]*$)/u, ' o ')}`;

/** Por qué no queda nada en lo que se quiere usar. */
function explicarMudanza(que: string, { linea, antes, mudado }: Fallo): string {
  switch (mudado) {
    case 'en-la-misma-linea':
      return `${que} se mueve en esta misma línea, y en ella se vuelve a usar. La segunda vez ya no tiene nada dentro.`;
    case 'en-otra-vuelta':
      return antes.includes(linea)
        ? `${que} se mueve aquí, y si el programa vuelve a pasar por esta línea ya no tendrá nada dentro.`
        : `El valor de ${que} se va en ${enCadaCamino(antes)}. Si el bucle da otra vuelta, al llegar aquí ya no estará.`;
    case 'quiza':
      return `El valor de ${que} puede haberse ido en ${enCadaCamino(antes)}. Basta con que haya un camino que lo deje vacío para que \`rustc\` no deje usarlo.`;
    case 'antes':
    case null:
      return `El valor de ${que} se fue en ${enCadaCamino(antes)}. Desde entonces no hay nada que usar.`;
  }
}

const PROHIBIDO =
  'Para cambiarlo hace falta que la variable sea `mut` o llegar a él por una referencia `&mut`.';

export function explicarFallo(fallo: Fallo, banda: Banda | null): string {
  const { codigo: cual, linea, sitio, antes, seVe } = fallo;
  const que = comoSeDice(sitio);
  const suyo =
    banda === null
      ? 'El préstamo'
      : `El préstamo de ${banda.desde === linea ? 'esta misma línea' : `la línea ${banda.desde}`}`;
  const dura = banda === null ? '' : hastaDonde(banda);
  const lector = banda !== null && !banda.exclusivo;
  switch (cual) {
    case 'E0499':
      return `Aquí se presta ${que} en exclusiva, y ya lo estaba. ${suyo} también es exclusivo, y ${dura}.`;
    case 'E0502':
      return lector
        ? `Aquí se quiere cambiar ${que} mientras alguien lo lee. ${suyo} es para leer, y ${dura}.`
        : `Aquí se quiere leer ${que}, que está prestado en exclusiva. ${suyo} puede estar cambiándolo, y ${dura}.`;
    case 'E0503':
      return `Aquí se lee ${que}, que está prestado en exclusiva. ${suyo} puede estar cambiándolo, y ${dura}.`;
    case 'E0505':
      return `Aquí se mueve ${que}, y alguien lo tiene prestado. ${suyo} quedaría apuntando a un sitio vacío, y ${dura}.`;
    case 'E0506':
      return `Aquí se le da otro valor a ${que} mientras está prestado. ${suyo} señala al valor de antes, y ${dura}.`;
    case 'E0382':
      return explicarMudanza(que, fallo);
    case 'E0381':
      return `Hay un camino por el que se llega aquí sin haberle dado ningún valor a ${que}.`;
    case 'E0384':
      return `${que} ya tenía un valor y no se declaró con \`mut\`, así que no se le puede dar otro.`;
    case 'E0507':
      return `${que} no es de quien quiere llevárselo. Si se moviera, a su dueño le quedaría un hueco sin que él lo supiera.`;
    case 'E0594':
      return `${que} no se puede cambiar desde aquí. ${PROHIBIDO}`;
    case 'E0596':
      return antes.length > 0
        ? `${que} se declara aquí sin \`mut\`, y en ${antes.length === 1 ? 'la línea' : 'las líneas'} ${juntar(antes.map(String))} se quiere cambiar.`
        : `${que} no se puede prestar en exclusiva, porque no se puede cambiar. ${PROHIBIDO}`;
    case 'E0515':
      return sitio === SIN_NOMBRE
        ? 'La función devuelve una referencia a un valor que se ha creado aquí mismo y que muere al salir.'
        : `La función devuelve una referencia a ${que}, y ${que} muere al salir de ella.`;
    case 'E0597':
      return `${que} muere en la línea ${seVe}, donde se cierra su bloque, y su préstamo de la línea ${banda?.desde ?? linea} sigue haciendo falta: ${dura}.`;
    case 'E0716':
      return `Lo que se presta aquí es un valor que nadie guarda, y muere al acabar la línea ${seVe}. El préstamo sigue haciendo falta: ${dura}.`;
    case 'E0521':
      return 'La función a la que se llama pide una referencia que dure todo el programa, y la que se le da solo vale lo que diga quien llame a esta.';
    case 'E0621':
      return 'A una de las dos referencias la firma no le pone nombre al tiempo de vida, así que nadie ha prometido que vaya a durar tanto como la otra.';
    case 'E0106':
      return "Falta decir de dónde sale la referencia, porque hay más de un sitio posible o no hay ninguno. Se dice con un tiempo de vida, como `'a`.";
    case 'E0261':
      return 'Se usa un tiempo de vida que no se ha declarado entre `<` y `>`.';
    case null:
      return 'La firma no dice que una referencia vaya a durar tanto como la otra, y aquí hace falta.';
  }
}
