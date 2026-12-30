/** Cómo se nombra cada tarea, lo que se cuenta en cada paso y lo que dice el botón que lo da. */
import { citarCodigo, literal } from '#dominio/texto/marcado.ts';
import { funcionDe, queToca, sentenciaDe } from './bucle.ts';
import type { Estado, Hecho, Marco, Tarea } from './bucle.ts';

const enLista = (cosas: readonly string[]): string => new Intl.ListFormat('es').format(cosas);
const conMayuscula = (texto: string): string => texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);

export function nombreDeFuncion(estado: Pick<Estado, 'programa'>, cual: number): string {
  if (cual === 0) return 'el programa';
  const { nombre, linea } = funcionDe(estado, cual);
  return nombre === null ? `la función de la línea ${linea}` : `\`${nombre}\``;
}

/** «de `pide`», «del programa». */
const de = (nombre: string): string => (nombre.startsWith('el ') ? `del ${nombre.slice(3)}` : `de ${nombre}`);

/** «`pide('Ana')`», si a la función hay que darle algo. */
function conLoDado(estado: Pick<Estado, 'programa'>, { funcion, valores }: Marco): string {
  const { nombre, parametros } = funcionDe(estado, funcion);
  return nombre === null || parametros.length === 0
    ? nombreDeFuncion(estado, funcion)
    : citarCodigo(`${nombre}(${parametros.map((uno) => `'${valores[uno] ?? ''}'`).join(', ')})`);
}

export function nombrar(estado: Pick<Estado, 'programa'>, tarea: Tarea): string {
  const otraVez = tarea.vez > 1 ? `, la ${tarea.vez}.ª vez` : '';
  if (tarea.clase === 'enlace')
    return `${tarea.de === null ? 'el aviso a una promesa' : 'el enlace entre dos promesas'}${otraVez}`;
  const funcion = conLoDado(estado, tarea);
  return `${tarea.clase === 'await' ? `lo que queda ${de(funcion)}` : funcion}${otraVez}`;
}

/** Lo primero que va a hacer una tarea, para que quepa en su etiqueta. */
export function breveDe(estado: Pick<Estado, 'programa'>, tarea: Tarea): string {
  if (tarea.clase === 'enlace') return 'promesa';
  const sentencia = sentenciaDe(estado, tarea);
  switch (sentencia?.tipo) {
    case undefined:
      return 'nada';
    case 'escribe':
      return sentencia.textos
        .map((uno) => ('literal' in uno ? uno.literal : (tarea.valores[uno.parametro] ?? '')))
        .join(' ');
    case 'temporizador':
      return 'setTimeout';
    case 'cumplida':
      return 'then';
    case 'llama':
      return `${funcionDe(estado, sentencia.funcion).nombre ?? ''}()`;
    case 'espera':
      return 'await';
  }
}

/** La línea por la que va a empezar. Un enlace no es de ninguna. */
export function lineaDe(estado: Pick<Estado, 'programa'>, tarea: Tarea | Marco): number | null {
  if (!('funcion' in tarea)) return null;
  return sentenciaDe(estado, tarea)?.linea ?? funcionDe(estado, tarea.funcion).linea;
}

/* — Lo que ha pasado en un paso ————————————————————————————————————————————————— */

function buscar(estados: readonly Estado[], id: number): Tarea | undefined {
  for (const { enMarcha, micro, temporizadores, promesas } of estados) {
    const todas = [
      ...(enMarcha === null ? [] : [enMarcha]),
      ...micro,
      ...temporizadores,
      ...promesas.flatMap(({ esperan }) => esperan),
    ];
    const suya = todas.find((tarea) => tarea.id === id);
    if (suya !== undefined) return suya;
  }
  return undefined;
}

type Nombra = (id: number) => string;

function contarLoQueCuelga(
  { de: quien, espera, tareas }: Extract<Hecho, { tipo: 'cuelga' }>,
  nombre: Nombra,
  funcion: string,
): string {
  const [primera, ...demas] = tareas.map(nombre);
  const cola = `${primera ?? ''} va a la cola de microtareas.`;
  const empieza =
    quien === null
      ? `La promesa ya está cumplida, así que ${cola}`
      : espera
        ? `${conMayuscula(primera ?? '')} espera a que acabe ${funcion}.`
        : `${conMayuscula(funcion)} ya ha acabado, así que ${cola}`;
  if (demas.length === 0) return empieza;
  const [otra] = demas;
  return demas.length === 1 && otra !== undefined
    ? `${empieza} ${conMayuscula(otra)} espera a que acabe esa.`
    : `${empieza} ${conMayuscula(enLista(demas))} esperan, cada una a la de delante.`;
}

function contarUno(antes: Estado, hecho: Hecho, nombre: Nombra): string {
  switch (hecho.tipo) {
    case 'escribe':
      return `Escribe «${literal(hecho.texto)}».`;
    case 'temporizador':
      return `Apunta ${nombre(hecho.tarea)} para dentro de ${hecho.milisegundos} ms y sigue.`;
    case 'cuelga':
      return contarLoQueCuelga(hecho, nombre, hecho.de === null ? '' : nombreDeFuncion(antes, hecho.de));
    case 'llama':
      return `Entra en ${nombreDeFuncion(antes, hecho.funcion)}.`;
    case 'se-para': {
      const quien = conMayuscula(nombreDeFuncion(antes, hecho.funcion));
      return hecho.hasta === null
        ? `${quien} se para, y lo que le queda va a la cola de microtareas.`
        : `${quien} se para hasta que acabe ${nombreDeFuncion(antes, hecho.hasta)}.`;
    }
    case 'avisa': {
      const cuales = hecho.tareas.map(nombre);
      return `Al acabar, ${enLista(cuales)} ${cuales.length === 1 ? 'entra' : 'entran'} en la cola.`;
    }
    case 'devuelve-promesa':
      return 'Ha dado otra promesa, y enlazarla va a la cola.';
    case 'enlaza':
      return hecho.espera
        ? 'La segunda no se ha cumplido todavía, y avisar a la primera tiene que esperar.'
        : 'La segunda ya está cumplida, y avisar a la primera va a la cola.';
    case 'acaba-el-programa':
      return 'El programa ha llegado al final.';
    case 'saca': {
      const suya = nombre(hecho.tarea);
      if (hecho.de === 'micro') {
        const esFuncion = /^(?:[`«]|la )/u.test(suya);
        return `Sale ${suya}, que es ${esFuncion ? 'la primera' : 'lo primero'} de la cola.`;
      }
      const cual = suya.replace('la función de la línea', 'la línea');
      const suena = `suena el temporizador de ${cual}`;
      return `La cola de microtareas está vacía. ${hecho.pasan > 0 ? `Pasa${hecho.pasan === 1 ? '' : 'n'} ${hecho.pasan} ms y ${suena}` : conMayuscula(suena)}.`;
    }
    case 'nada-que-hacer':
      return 'Ya no queda nada que hacer. Cambia el programa y vuelve a empezar.';
  }
}

/** Lo que ha pasado en un paso. Hace falta el estado de antes, porque lo que ha acabado ya no está. */
export function contar(antes: Estado, hechos: readonly Hecho[], despues: Estado): string {
  const nombre: Nombra = (id) => {
    const tarea = buscar([despues, antes], id);
    return tarea === undefined ? 'una tarea' : nombrar(antes, tarea);
  };
  const frases = hechos.map((hecho) => contarUno(antes, hecho, nombre));
  if (queToca(despues) === null && hechos.every(({ tipo }) => tipo !== 'nada-que-hacer'))
    frases.push('No queda nada en ninguna cola, y aquí acaba todo.');
  return frases.join(' ');
}

/* — Lo que se va a hacer ————————————————————————————————————————————————————— */

export function loQueToca(estado: Estado): string {
  const toca = queToca(estado);
  if (toca === null) return 'Seguir';
  if (toca.tipo === 'ejecutar') return `Ejecutar la línea ${toca.sentencia.linea}`;
  if (toca.de === 'micro') return 'Sacar la primera microtarea';
  return toca.pasan > 0 ? 'Esperar al temporizador' : 'Sacar el temporizador siguiente';
}
