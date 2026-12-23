/** Cómo se cuenta cada paso: qué va a pasar y qué ha pasado. */
import type { Narracion } from '../../nucleo/motor.ts';
import { codigo, juntar } from '../comun/lenguaje.ts';
import { comoSeDice, explicarFallo, nombreDeError, quienes } from './explicar.ts';
import type { Accion, Banda, Estado, Fallo, Suceso, Variable } from './tipos.ts';

const noHayLinea = (linea: number): string => `No hay ninguna línea ${linea}`;

/** Lo que va a pasar con una línea del programa. Se cuentan desde 1, como las ve quien lee. */
function describirLinea(accion: Extract<Accion, { linea: number }>, cuantas: number): string {
  const { linea } = accion;
  if (linea < 1 || linea > cuantas) return noHayLinea(linea);
  switch (accion.tipo) {
    case 'cambiar-linea': {
      const texto = accion.texto.trim();
      return texto === ''
        ? `La línea ${linea} se queda vacía`
        : `La línea ${linea} pasa a ser ${codigo(texto)}`;
    }
    case 'quitar-linea':
      return `Se quita la línea ${linea}`;
    case 'subir-linea':
      return linea === 1 ? 'La línea 1 ya es la primera' : `La línea ${linea} sube un puesto`;
    case 'bajar-linea':
      return linea === cuantas ? `La línea ${linea} ya es la última` : `La línea ${linea} baja un puesto`;
  }
}

export function describir(accion: Accion, { codigo: escrito, leidas }: Estado): string {
  switch (accion.tipo) {
    case 'leer': {
      const lineas = escrito.split('\n');
      const lugar = lineas.findIndex((texto, cual) => cual >= leidas && texto.trim() !== '');
      return lugar === -1
        ? 'No quedan líneas'
        : `Se lee la línea ${lugar + 1}, ${codigo((lineas[lugar] ?? '').trim())}`;
    }
    case 'desde-el-principio':
      return 'Se vuelve a la primera línea';
    case 'escribir':
      return 'Se escribe otro programa';
    case 'cambiar-linea':
    case 'quitar-linea':
    case 'subir-linea':
    case 'bajar-linea':
      return describirLinea(accion, escrito.split('\n').length);
    case 'reglas':
      return accion.reglas === 'usos'
        ? 'Los préstamos pasan a acabar en su último uso'
        : 'Los préstamos pasan a durar hasta su llave';
  }
}

const enLineas = (fallos: readonly Fallo[]): string =>
  juntar(fallos.map((fallo) => `${nombreDeError(fallo.codigo)} en la línea ${fallo.linea}`));

const empieza = ({ sitio, exclusivo, reservado }: Banda): string =>
  reservado
    ? `${comoSeDice(sitio)} se reserva en exclusiva.`
    : `Empieza un préstamo ${exclusivo ? 'exclusivo ' : ''}de ${comoSeDice(sitio)}${exclusivo ? '' : ' para leer'}.`;

/** Lo que no se puede hacer mientras dure, o por qué no estorba al que ya había. */
function mientras({ sitio, exclusivo, reservado }: Banda, junto: Banda | null): string {
  if (reservado)
    return 'Mientras se preparan los argumentos, todavía se puede leer. Al entrar en la función el préstamo pasa a ser exclusivo de verdad, y acaba cuando ella vuelve.';
  if (junto !== null && !exclusivo && !junto.exclusivo)
    return `No estorba al que empezó en la línea ${junto.desde}, porque ninguno de los dos cambia nada.`;
  if (junto !== null && junto.sitio !== sitio)
    return `No estorba al que empezó en la línea ${junto.desde}, que es de ${comoSeDice(junto.sitio)}, otro sitio de la memoria.`;
  return exclusivo
    ? 'Hasta que acabe, nadie más puede ni mirarlo.'
    : 'Hasta que acabe, nadie lo puede cambiar.';
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'lee':
      return { texto: `Línea ${suceso.linea}, ${codigo(suceso.texto)}.`, piezas: suceso.piezas };
    case 'nace': {
      const { nombre, tras, id, tipo } = suceso.variable;
      return {
        texto:
          tras[0] === 'vacía'
            ? `Nace ${codigo(nombre)}, todavía sin valor.`
            : `Nace ${codigo(nombre)}, de tipo ${codigo(tipo)}.`,
        piezas: [id, 'variables'],
      };
    }
    case 'presta': {
      const { banda, junto } = suceso;
      return { texto: `${empieza(banda)} ${mientras(banda, junto)}`, piezas: [banda.id, 'prestamos'] };
    }
    case 'acaba': {
      const { sitio, lleva, desde, id, hastaLaLlave } = suceso.banda;
      const quien = hastaLaLlave
        ? 'se cierra el bloque de quien lo lleva'
        : lleva.length === 0
          ? 'nadie lo vuelve a usar'
          : `${quienes(lleva)} no se ${lleva.length === 1 ? 'vuelve' : 'vuelven'} a usar`;
      return {
        texto: `Aquí acaba el préstamo de ${comoSeDice(sitio)} que empezó en la línea ${desde}, porque ${quien}.`,
        piezas: [id, 'prestamos'],
      };
    }
    case 'permite': {
      const { sitio, como, desde } = suceso.permiso;
      return {
        texto: `${codigo(sitio)} se puede ${como}: el préstamo que lo impedía acabó en la línea ${desde}.`,
      };
    }
    case 'mueve': {
      const { nombre, id } = suceso.variable;
      return {
        texto: suceso.aMedias
          ? `Un trozo de ${codigo(nombre)} se va a otro sitio. Entera ya no se puede usar.`
          : `El valor de ${codigo(nombre)} se va a otro sitio, y la variable se queda vacía.`,
        piezas: [id],
      };
    }
    case 'muere': {
      const { variables, vacias } = suceso;
      const nombres = (suyas: readonly Variable[]): string =>
        juntar(suyas.map(({ nombre }) => codigo(nombre)));
      const yaVacias =
        vacias.length === 0
          ? '.'
          : variables.length === 1
            ? ', que ya estaba vacía: ahí no hay nada que destruir.'
            : `. ${nombres(vacias)} ya ${vacias.length === 1 ? 'estaba vacía' : 'estaban vacías'}, y ahí no hay nada que destruir.`;
      return {
        texto: `Se cierra el bloque y ${variables.length === 1 ? 'muere' : 'mueren'} ${nombres(variables)}${yaVacias}`,
        piezas: [],
      };
    }
    case 'falla':
      return {
        texto: `Error ${suceso.fallo.codigo ?? 'sin código'}, en la línea ${suceso.fallo.linea}. ${explicarFallo(suceso.fallo, suceso.banda)}`,
        piezas: [suceso.fallo.id, 'veredicto'],
      };
    case 'termina':
      return suceso.fallos.length === 0
        ? { texto: 'Se acaba el programa sin un solo error. `rustc` lo compila.', piezas: ['veredicto'] }
        : {
            texto: `Se acaba el programa, y no compila: ${enLineas(suceso.fallos)}.`,
            piezas: [],
          };
    case 'edita':
      return {
        texto:
          suceso.fallos.length === 0
            ? 'Con este cambio, el programa compila.'
            : `Con este cambio no compila: ${enLineas(suceso.fallos)}.`,
        piezas: suceso.piezas,
      };
    case 'vuelve':
      return { texto: 'Se vuelve a leer desde la primera línea.', piezas: suceso.piezas };
    case 'no-se-entiende': {
      const { linea, porque, noCompila = false } = suceso.porque;
      return {
        texto: `La mesa no llega a comprobar el programa. En la línea ${linea}, ${porque}. ${noCompila ? '`rustc` tampoco lo compila.' : 'Eso no quiere decir que `rustc` lo rechace.'}`,
        piezas: suceso.piezas,
      };
    }
    case 'no-hay-linea':
      return { texto: `${noHayLinea(suceso.linea)}.` };
    case 'en-el-borde':
      return { texto: `La línea ${suceso.linea} ya es la ${suceso.borde}.` };
    case 'todo-leido':
      return { texto: 'El programa ya está leído entero.' };
    case 'igual':
      return { texto: 'Se queda como estaba.' };
  }
}
