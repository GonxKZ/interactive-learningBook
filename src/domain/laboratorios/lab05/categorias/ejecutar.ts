/**
 * La actividad de los objetos que cuentan lo que les pasa: unas líneas de C++ ejecutadas de suceso en
 * suceso. Cada objeto de tipo `T` nace una vez y muere una vez, tenga nombre o no, y se ve de quién se
 * copió o a quién vació.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { citar, codigo } from '../comun/citas.ts';
import { ejecutar, OPCIONES } from '../comun/programa.ts';
import type { Ejecucion, Objeto, Suceso } from '../comun/programa.ts';
import { noProcede } from './modelo.ts';
import type { Ejecutando, Maquina } from './modelo.ts';

const GUARDADAS = 64;
const guardadas = new Map<string, Ejecucion>();

export function ejecucionDe({ lineas, modo }: Pick<Ejecutando, 'lineas' | 'modo'>): Ejecucion {
  const clave = `${modo} ${lineas}`;
  const guardada = guardadas.get(clave);
  if (guardada !== undefined) return guardada;
  const nueva = ejecutar(lineas, modo);
  const [primera] = guardadas.keys();
  if (guardadas.size >= GUARDADAS && primera !== undefined) guardadas.delete(primera);
  guardadas.set(clave, nueva);
  return nueva;
}

/** Si algo no compila, decirlo es el último paso. */
const pasosDe = ({ sucesos, fallo }: Ejecucion): number => sucesos.length + (fallo === null ? 0 : 1);

// ─── Cómo está todo en un instante ──────────────────────────────────────────────────────────────

export interface ObjetoVisto {
  readonly objeto: Objeto;
  readonly valor: number;
  readonly vive: boolean;
  readonly como: 'valor' | 'copia' | 'movimiento';
  readonly desde: number | null;
  /** Otro objeto se ha quedado con lo que tenía. */
  readonly vaciado: boolean;
}

export interface Instante {
  readonly objetos: ReadonlyMap<number, ObjetoVisto>;
  /** Las referencias, con el objeto que tienen detrás. */
  readonly referencias: ReadonlyMap<string, { readonly objeto: number; readonly aUnDato: boolean }>;
  readonly copias: number;
  readonly movimientos: number;
  /** La línea del último suceso; 0 si no ha pasado nada. */
  readonly linea: number;
}

export function instanteEn({ sucesos }: Ejecucion, hechos: number): Instante {
  const objetos = new Map<number, ObjetoVisto>();
  const referencias = new Map<string, { objeto: number; aUnDato: boolean }>();
  const cuentas = { valor: 0, copia: 0, movimiento: 0 };
  const cambiar = (numero: number | null, cambio: Partial<ObjetoVisto>): void => {
    const antes = numero === null ? undefined : objetos.get(numero);
    if (antes !== undefined) objetos.set(antes.objeto.numero, { ...antes, ...cambio });
  };
  let linea = 0;
  for (const suceso of sucesos.slice(0, hechos)) {
    ({ linea } = suceso);
    if (suceso.clase === 'nace') {
      const { objeto, valor, como, desde } = suceso;
      objetos.set(objeto.numero, { objeto, valor, vive: true, como, desde, vaciado: false });
    } else if (suceso.clase === 'asigna') cambiar(suceso.objeto, { valor: suceso.valor, vaciado: false });
    else if (suceso.clase === 'muere') cambiar(suceso.objeto, { vive: false });
    else if (suceso.clase === 'liga') {
      const { nombre, objeto, aUnDato } = suceso;
      referencias.set(nombre, { objeto, aUnDato });
    }
    if (suceso.clase !== 'nace' && suceso.clase !== 'asigna') continue;
    cuentas[suceso.como] += 1;
    const aSiMismo = suceso.clase === 'asigna' && suceso.desde === suceso.objeto;
    if (suceso.como === 'movimiento' && !aSiMismo) cambiar(suceso.desde, { valor: 0, vaciado: true });
  }
  const { copia: copias, movimiento: movimientos } = cuentas;
  return { objetos, referencias, copias, movimientos, linea };
}

/** «ninguna copia y 2 movimientos». */
function lasCopias({ copias, movimientos }: Instante): string {
  const deCopias = copias === 0 ? 'ninguna copia' : copias === 1 ? '1 copia' : `${copias} copias`;
  const deMovimientos =
    movimientos === 0
      ? 'ningún movimiento'
      : movimientos === 1
        ? '1 movimiento'
        : `${movimientos} movimientos`;
  return `${deCopias} y ${deMovimientos}`;
}

// ─── Lo que se cuenta ───────────────────────────────────────────────────────────────────────────

/** Cómo se llama a un objeto en una frase: «`a`», «el temporal 2». */
function llamar({ nombre, clase, numero }: Objeto): string {
  if (clase === 'temporal') return `el temporal ${numero}`;
  if (clase === 'variable') return codigo(nombre);
  if (nombre === '') return `el objeto ${numero}, que la función va a devolver`;
  return `${clase === 'parametro' ? 'el parámetro' : 'la variable'} ${codigo(nombre)} de la función`;
}

const deQuien = (nombre: string): string =>
  nombre.startsWith('el ') ? `del ${nombre.slice(3)}` : `de ${nombre}`;
const aQuien = (nombre: string): string =>
  nombre.startsWith('el ') ? `al ${nombre.slice(3)}` : `a ${nombre}`;
const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

function contar(suceso: Suceso, { objetos }: Instante): string {
  const suyo = (numero: number | null): string => {
    const visto = numero === null ? undefined : objetos.get(numero);
    return visto === undefined ? 'otro objeto' : llamar(visto.objeto);
  };
  switch (suceso.clase) {
    case 'nace': {
      const quien = llamar(suceso.objeto);
      const { valor, desde } = suceso;
      if (suceso.como === 'copia')
        return `Nace ${quien} como copia ${deQuien(suyo(desde))}. Ahora hay dos objetos con un ${valor}.`;
      if (suceso.como === 'movimiento')
        return `Nace ${quien} vaciando ${aQuien(suyo(desde))}: se queda con el ${valor} y deja un 0.`;
      return `Nace ${quien} con un ${valor}. No se copia ni se mueve nada.`;
    }
    case 'asigna': {
      const quien = suyo(suceso.objeto);
      if (suceso.desde === suceso.objeto)
        return `${mayuscula(quien)} se asigna a sí mismo y sigue valiendo ${suceso.valor}.`;
      if (suceso.como === 'copia')
        return `${mayuscula(quien)} ya existía y pasa a valer ${suceso.valor}, copiado ${deQuien(suyo(suceso.desde))}.`;
      if (suceso.como === 'movimiento')
        return `${mayuscula(quien)} ya existía y se queda con el ${suceso.valor} ${deQuien(suyo(suceso.desde))}, que acaba con un 0.`;
      return `${mayuscula(quien)} pasa a valer ${suceso.valor}.`;
    }
    case 'liga': {
      const a = suceso.aUnDato ? `al \`n\` ${deQuien(suyo(suceso.objeto))}` : aQuien(suyo(suceso.objeto));
      const nombre = codigo(suceso.nombre);
      return suceso.alarga
        ? `${nombre} se liga ${a}, que iba a morir en el \`;\`. Ahora vivirá lo que viva ${nombre} (\`[class.temporary]\` ¶6).`
        : `${nombre} se liga ${a}. No nace ningún objeto: es otra manera de llegar al mismo.`;
    }
    case 'permiso':
      return `\`std::move\` no cambia nada. Devuelve una referencia ${aQuien(suyo(suceso.objeto))}, y quien la reciba tiene permiso para vaciarlo.`;
    case 'muere': {
      const quien = suyo(suceso.objeto);
      if (suceso.porque === 'expresion') return `Acaba la expresión y muere ${quien}.`;
      if (suceso.porque === 'funcion') return `La función acaba y muere ${quien}.`;
      return `Se cierra la llave y muere ${quien}.`;
    }
    case 'indefinido':
      return `Aquí se usa ${suyo(suceso.objeto)}, que ya ha muerto. La norma no dice qué pasa a partir de este punto (\`[basic.life]\` ¶7).`;
    case 'desborda':
      return 'La cuenta da un número que no cabe en un `int`. La norma no dice qué pasa a partir de este punto (`[expr.pre]` ¶4).';
  }
}

function contarFallo({ fallo }: Ejecucion): string {
  if (fallo === null) return '';
  const lo = fallo.regla === null ? '' : ` Lo dice ${citar(fallo.regla)}.`;
  const donde =
    fallo.clase === 'error'
      ? `La línea ${fallo.linea} no compila.`
      : `La mesa se para en la línea ${fallo.linea}.`;
  return `${donde} ${fallo.mensaje}${lo}`;
}

function contarFinal(ejecucion: Ejecucion): string {
  if (ejecucion.fallo !== null) return contarFallo(ejecucion);
  const final = instanteEn(ejecucion, Infinity);
  const deT = [...final.objetos.values()].filter(({ objeto }) => objeto.tipo === 'T').length;
  return `Ha terminado: ${deT === 1 ? 'ha nacido 1 objeto' : `han nacido ${deT} objetos`} de tipo \`T\`, con ${lasCopias(final)}.`;
}

// ─── La máquina ─────────────────────────────────────────────────────────────────────────────────

const idDeObjeto = (numero: number): IdPieza => `objeto-${numero}`;
const idDeReferencia = (nombre: string): IdPieza => `referencia-${nombre}`;
const idDeLinea = (numero: number): IdPieza => `linea-${numero}`;

const lineasDe = ({ lineas }: Ejecutando): readonly string[] => lineas.split('\n');

function piezas(estado: Ejecutando): readonly IdPieza[] {
  const { objetos, referencias } = instanteEn(ejecucionDe(estado), estado.hechos);
  return [
    'programa',
    'cuentas',
    ...[...objetos.keys()].map(idDeObjeto),
    ...[...referencias.keys()].map(idDeReferencia),
  ];
}

export const ejecutando: Maquina<Ejecutando> = {
  aplicar: (estado, accion) => {
    const ejecucion = ejecucionDe(estado);
    const total = pasosDe(ejecucion);
    if (accion.tipo === 'elegir')
      return noProcede('Aquí el orden lo fija la norma: solo se puede dejar que el programa siga.');
    if (estado.hechos >= total)
      return noProcede('El programa ya ha terminado. Cambia sus líneas para ejecutarlo otra vez.');
    const hechos = accion.tipo === 'terminar' ? total : estado.hechos + 1;
    const despues = { ...estado, hechos };
    const suceso = ejecucion.sucesos[estado.hechos];
    const texto =
      accion.tipo === 'terminar'
        ? contarFinal(ejecucion)
        : suceso === undefined
          ? contarFallo(ejecucion)
          : contar(suceso, instanteEn(ejecucion, hechos));
    const lineas = lineasDe(estado).map((_, posicion) => idDeLinea(posicion + 1));
    return { procede: true, estado: despues, texto, tocadas: [...piezas(despues), ...lineas] };
  },
  siguiente: (estado) => (estado.hechos < pasosDe(ejecucionDe(estado)) ? { tipo: 'seguir' } : null),
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Ejecutar todo lo que falta';
    const { sucesos, fallo } = ejecucionDe(estado);
    const linea = sucesos[estado.hechos]?.linea ?? fallo?.linea;
    const escrita = linea === undefined ? undefined : lineasDe(estado)[linea - 1];
    const cierra = sucesos[estado.hechos];
    if (cierra?.clase === 'muere' && cierra.porque === 'bloque') return 'Cerrar la llave';
    return escrita === undefined ? 'Seguir ejecutando' : `Seguir en ${codigo(escrita)}`;
  },
  piezas,
  examinar,
};

// ─── Las piezas ─────────────────────────────────────────────────────────────────────────────────

function examinar(estado: Ejecutando, id: IdPieza): PiezaViva | null {
  const ejecucion = ejecucionDe(estado);
  const instante = instanteEn(ejecucion, estado.hechos);
  if (id === 'programa') return elPrograma(estado, ejecucion, instante);
  if (id === 'cuentas') return lasCuentas(instante, estado);
  const linea = Number(/^linea-([1-9]\d*)$/u.exec(id)?.[1]);
  if (!Number.isNaN(linea)) return unaLinea(estado, ejecucion, instante, linea);
  const visto = instante.objetos.get(Number(/^objeto-([1-9]\d*)$/u.exec(id)?.[1]));
  if (visto !== undefined) return unObjeto(visto, instante);
  return id.startsWith('referencia-') ? unaReferencia(id.slice('referencia-'.length), instante) : null;
}

function elPrograma(estado: Ejecutando, ejecucion: Ejecucion, { linea }: Instante): PiezaViva {
  const lineas = lineasDe(estado);
  const acabado = estado.hechos >= pasosDe(ejecucion);
  return {
    id: 'programa',
    padre: null,
    nombre: 'El programa',
    valor: acabado
      ? ejecucion.fallo === null
        ? 'Terminado'
        : 'Parado'
      : linea === 0
        ? 'Sin empezar'
        : `En la línea ${linea} de ${lineas.length}`,
    explicacion: `Se compila con ${codigo(OPCIONES[estado.modo])}.${acabado ? ` ${contarFinal(ejecucion)}` : ''}`,
    partes: lineas.map((_, posicion) => idDeLinea(posicion + 1)),
    relaciones: [],
  };
}

function unaLinea(
  estado: Ejecutando,
  { sucesos, fallo }: Ejecucion,
  instante: Instante,
  numero: number,
): PiezaViva | null {
  const escrita = lineasDe(estado)[numero - 1];
  if (escrita === undefined) return null;
  const suyos = sucesos.filter(({ linea }) => linea === numero).length;
  const mal = fallo?.linea === numero && estado.hechos > sucesos.length;
  return {
    id: idDeLinea(numero),
    padre: 'programa',
    nombre: `Línea ${numero}`,
    valor: codigo(escrita),
    explicacion: mal
      ? contarFallo({ sucesos, fallo, numeros: new Map() })
      : numero > instante.linea
        ? 'Todavía no se ha llegado a ella.'
        : suyos === 1
          ? 'En ella pasa una cosa.'
          : `En ella pasan ${suyos} cosas, contando lo que muere.`,
    partes: [],
    relaciones: [],
  };
}

function lasCuentas(instante: Instante, { modo }: Ejecutando): PiezaViva {
  const porque: Readonly<Record<typeof modo, string>> = {
    cpp23: 'El compilador construye cada objeto en su sitio definitivo siempre que puede.',
    'cpp23-sin-elidir':
      'Con esta opción el compilador no se ahorra las copias que la norma le deja ahorrarse. Las que C++17 quitó de verdad siguen sin estar.',
    'cpp14-sin-elidir':
      'Así era antes de C++17: cada valor que devolvía una función era un objeto aparte, y había que moverlo a su sitio.',
  };
  return {
    id: 'cuentas',
    padre: null,
    nombre: 'Las cuentas',
    valor: mayuscula(lasCopias(instante)),
    explicacion: porque[modo],
    partes: [],
    relaciones: [],
  };
}

function unObjeto({ objeto, valor, vive, como, desde, vaciado }: ObjetoVisto, instante: Instante): PiezaViva {
  const origen = desde === null ? undefined : instante.objetos.get(desde);
  const quien = llamar(objeto);
  const nacio =
    origen === undefined
      ? 'Nació de un número, sin copiar ni mover nada.'
      : como === 'copia'
        ? `Nació como copia ${deQuien(llamar(origen.objeto))}.`
        : `Nació vaciando ${aQuien(llamar(origen.objeto))}.`;
  return {
    id: idDeObjeto(objeto.numero),
    padre: null,
    nombre: mayuscula(quien),
    valor: vive ? `Vive y vale ${valor}` : 'Ha muerto',
    explicacion: `Es de tipo ${codigo(`${objeto.constante ? 'const ' : ''}${objeto.tipo}`)}. ${nacio}${vaciado ? ' Otro objeto se quedó con lo que tenía. Sigue siendo un objeto entero, y morirá cuando le toque.' : ''}`,
    partes: [],
    relaciones:
      origen === undefined
        ? []
        : [
            como === 'copia'
              ? {
                  tipo: 'copia',
                  hacia: idDeObjeto(origen.objeto.numero),
                  explicacion: 'Lo hizo su constructor de copia, y el original se quedó igual.',
                }
              : {
                  tipo: 'copia',
                  matiz: 'vacia',
                  hacia: idDeObjeto(origen.objeto.numero),
                  explicacion:
                    'Lo hizo su constructor de movimiento, que se queda con lo de dentro y deja un 0.',
                },
          ],
  };
}

function unaReferencia(nombre: string, { referencias, objetos }: Instante): PiezaViva | null {
  const suya = referencias.get(nombre);
  const visto = suya === undefined ? undefined : objetos.get(suya.objeto);
  if (suya === undefined || visto === undefined) return null;
  return {
    id: idDeReferencia(nombre),
    padre: null,
    nombre: `La referencia ${codigo(nombre)}`,
    valor: visto.vive ? `Lleva ${aQuien(llamar(visto.objeto))}` : 'Lleva a un objeto muerto',
    explicacion: visto.vive
      ? 'No es un objeto: es otro nombre para el que tiene detrás.'
      : 'El objeto ha muerto y la referencia sigue escrita. Usarla ya no tiene un resultado que la norma defina.',
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: idDeObjeto(suya.objeto),
        explicacion: suya.aUnDato ? 'Lleva a su miembro `n`.' : 'Lleva al objeto entero.',
      },
    ],
  };
}
