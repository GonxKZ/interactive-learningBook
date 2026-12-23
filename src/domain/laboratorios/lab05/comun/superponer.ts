/**
 * El patrón encima del tipo: la plantilla de un parámetro se apoya sobre el tipo del argumento y se comparan
 * capa a capa, de fuera hacia dentro. Mientras las capas coinciden, el patrón baja. Cuando llega a un hueco,
 * lo que queda debajo es la respuesta. Si una capa no coincide, no hay ningún `T` que lo arregle.
 *
 * Es N4950 [temp.deduct.type], con lo que [temp.deduct.call] ¶4 deja pasar en una llamada: que al molde le
 * sobre algún `const` de dentro, porque un `int*` se puede convertir en `const int*`.
 */
import { desglosar, deTipo, escondeSusArgumentos, huecosDe, mismoValor, nombraAlguno } from './huecos.ts';
import type { Hueco, LeerArgumento, Valor } from './huecos.ts';
import { calificar, cvDe, escribirLimite, escribirTipo, sinCv } from './tipos.ts';
import type { Cv, Tipo, TipoFuncion } from './tipos.ts';

export interface CapaPuesta {
  /**
   * `coincide`: las dos llevan lo mismo y se sigue por dentro. `hueco`: aquí hay un parámetro, y se lleva lo
   * que queda. `igual`: sin huecos, y son el mismo tipo. `sin-deducir`: de aquí no se saca nada. `choca`: no
   * encajan.
   */
  readonly encaje: 'coincide' | 'hueco' | 'igual' | 'sin-deducir' | 'choca';
  /** Lo que hay en esta capa del patrón: «*», «[N]», «const T». */
  readonly molde: string;
  /** Lo que hay debajo: «*», «[3]», «const char». */
  readonly debajo: string;
  readonly porque: string;
  readonly regla: string;
  /** El hueco y lo que se queda. */
  readonly respuestas: readonly Respuesta[];
  /** El `const` que el patrón pide y el tipo no tiene. Hace falta una conversión que lo ponga. */
  readonly pideMas: Cv;
  /** Va con `choca`: aquí no se sabe si encajan. */
  readonly limite?: boolean;
  readonly dentro: readonly CapaPuesta[];
}

export interface Respuesta {
  readonly hueco: string;
  readonly valor: Valor;
  /** Con qué elemento de un paquete se corresponde. */
  readonly posicion: number | null;
}

export interface Tablero {
  readonly huecos: ReadonlyMap<string, Hueco>;
  readonly leerArgumento: LeerArgumento;
  /** De qué tipo es el número que lleva una plantilla en ese sitio: en `std::array<T, N>`, `N` es `std::size_t`. */
  readonly tipoDelNumero: (plantilla: string, posicion: number) => string | null;
  /** ¿Hereda de otra? Entonces `Base<T>` también puede encajar sobre ella ([temp.deduct.call] ¶4.3). */
  readonly hereda?: (tipo: Tipo) => boolean;
  /** ¿Puede dejarse sin escribir alguno de sus argumentos? */
  readonly conOmision?: (plantilla: string) => boolean;
}

const falta = (unos: Cv, otros: Cv): Cv => unos.filter((cual) => !otros.includes(cual));
const enTexto = (tipo: Tipo): string => `\`${escribirTipo(tipo)}\``;
const enLista = (cv: Cv): string => cv.map((cual) => `\`${cual}\``).join(' y ');

const REGLA = '[temp.deduct.type] ¶8';

type Datos = Partial<CapaPuesta> & Pick<CapaPuesta, 'encaje' | 'molde' | 'debajo' | 'porque'>;
const capa = (datos: Datos): CapaPuesta => ({
  regla: REGLA,
  respuestas: [],
  pideMas: [],
  dentro: [],
  ...datos,
});

/** Todas las respuestas que hay en una capa y en las de dentro, en el orden en que se encuentran. */
export const respuestasDe = ({ respuestas, dentro }: CapaPuesta): readonly Respuesta[] => [
  ...respuestas,
  ...dentro.flatMap(respuestasDe),
];

/** La primera capa que no encaja, o `null` si encajan todas. */
export function dondeChoca(puesta: CapaPuesta): CapaPuesta | null {
  if (puesta.encaje === 'choca') return puesta;
  for (const suya of puesta.dentro) {
    const choque = dondeChoca(suya);
    if (choque !== null) return choque;
  }
  return null;
}

const NOMBRES: Readonly<Record<Exclude<Tipo['clase'], 'nombrado'>, string>> = {
  fundamental: 'un tipo del lenguaje',
  parametro: 'un tipo por decidir',
  marcador: 'un tipo por decidir',
  expresion: 'un tipo por calcular',
  puntero: 'un puntero',
  referencia: 'una referencia',
  miembro: 'un puntero a miembro',
  array: 'un array',
  funcion: 'una función',
};

/** «un puntero», «un `std::vector`», «una clase». */
function queEs(tipo: Tipo): string {
  if (tipo.clase !== 'nombrado') return NOMBRES[tipo.clase];
  if (tipo.nombre === 'std::nullptr_t') return 'otra cosa, el tipo de `nullptr`';
  const partes = desglosar(tipo.nombre);
  if (partes !== null) return `una clase hecha con \`${partes.plantilla}\``;
  return tipo.clave === 'enum' ? 'un `enum`' : tipo.clave === null ? 'un tipo con nombre' : 'una clase';
}

/** Lo que lleva solo la capa de fuera de un tipo. */
function signoDe(tipo: Tipo): string {
  switch (tipo.clase) {
    case 'puntero':
      return ['*', ...tipo.cv].join(' ');
    case 'referencia':
      return tipo.valor === 'lvalue' ? '&' : '&&';
    case 'miembro':
      return [`${tipo.de}::*`, ...tipo.cv].join(' ');
    case 'array':
      return `[${escribirLimite(tipo.limite)}]`;
    case 'funcion':
      return `(${tipo.parametros.map(({ tipo: suyo, paquete }) => `${escribirTipo(suyo)}${paquete ? '...' : ''}`).join(', ')}${tipo.variadica ? ', ...' : ''})`;
    case 'fundamental':
    case 'nombrado':
    case 'parametro':
    case 'marcador':
    case 'expresion':
      return escribirTipo(tipo);
  }
}

/**
 * Apoya el patrón sobre el tipo. Con `exacto` tienen que coincidir también todos los `const`: es lo que pasa
 * dentro de los `<…>` de una plantilla y en los parámetros de una función.
 */
export function superponer(molde: Tipo, tipo: Tipo, tablero: Tablero, exacto = false): CapaPuesta {
  if (molde.clase === 'parametro' && tablero.huecos.has(molde.nombre))
    return llenarHueco(molde, tipo, exacto);
  const nombres = new Set(tablero.huecos.keys());
  if (huecosDe(molde, nombres).size === 0) return sinHuecos(molde, tipo, exacto);
  if (molde.clase === 'expresion')
    return sinDeducir(
      molde,
      tipo,
      'De lo que hay dentro de un `decltype` no se deduce nada.',
      '[temp.deduct.type] ¶5.2',
    );
  if (molde.clase === 'nombrado' && escondeSusArgumentos(molde.nombre))
    return sinDeducir(
      molde,
      tipo,
      `Muchos argumentos distintos podrían acabar dando ${enTexto(tipo)}. El compilador no va hacia atrás para buscarlos.`,
      '[temp.deduct.type] ¶5.1',
    );
  if (molde.clase !== tipo.clase) {
    return capa({
      encaje: 'choca',
      molde: signoDe(molde),
      debajo: signoDe(tipo),
      porque: `El patrón pide ${queEs(molde)}, y debajo hay ${queEs(tipo)}: ${enTexto(tipo)}.`,
    });
  }
  return porClase(molde, tipo, tablero, exacto);
}

/** `T`, quizá con `const`: se queda con todo lo que hay debajo, menos lo que el patrón ya pone. */
function llenarHueco(molde: Extract<Tipo, { clase: 'parametro' }>, tipo: Tipo, exacto: boolean): CapaPuesta {
  const suyos = cvDe(tipo);
  const pideMas = falta(molde.cv, suyos);
  const datos = { molde: escribirTipo(molde), debajo: escribirTipo(tipo), pideMas };
  if (tipo.clase === 'funcion' && pideMas.length > 0)
    return capa({
      ...datos,
      encaje: 'choca',
      porque: `El patrón pide ${enLista(pideMas)}, y debajo hay una función. A una función no se le puede poner.`,
      regla: '[dcl.fct] ¶11',
    });
  if (exacto && pideMas.length > 0) {
    return capa({
      ...datos,
      encaje: 'choca',
      porque: `Aquí los tipos tienen que ser idénticos, y a ${enTexto(tipo)} le falta ${enLista(pideMas)}.`,
    });
  }
  const queda = calificar(sinCv(tipo), falta(suyos, molde.cv));
  const puesto = molde.cv.filter((cual) => suyos.includes(cual));
  return capa({
    ...datos,
    encaje: 'hueco',
    porque: `El hueco se queda con lo que hay debajo: ${enTexto(queda)}.${puesto.length > 0 ? ` El ${enLista(puesto)} ya lo pone el patrón.` : ''}${pideMas.length > 0 ? ` El ${enLista(pideMas)} lo añade el patrón.` : ''}`,
    respuestas: [{ hueco: molde.nombre, valor: deTipo(queda), posicion: null }],
  });
}

/**
 * Lo mismo, si debajo hay un array al que se le va a ligar una referencia. Un puntero suelto se puede convertir
 * en otro con más `const` por dentro, y los de un array no: tendría que cambiar el array entero ([temp.deduct.call]
 * ¶4.2). Por fuera de sus elementos sí se puede añadir uno, porque entonces es la referencia la que lo pide.
 */
export function sinConvertirElementos(puesta: CapaPuesta, tipo: Tipo): CapaPuesta {
  if (tipo.clase !== 'array') return puesta;
  const cerrar = (capa: CapaPuesta, porDentro: boolean): CapaPuesta => {
    if (porDentro && capa.pideMas.length > 0)
      return {
        ...capa,
        encaje: 'choca',
        porque: `El patrón pide además ${enLista(capa.pideMas)}. A un puntero suelto se le podría añadir al convertirlo, y los que hay dentro de un array no se convierten.`,
        regla: '[temp.deduct.call] ¶4.2',
        respuestas: [],
        dentro: [],
      };
    const esElArray = capa.debajo.startsWith('[');
    return { ...capa, dentro: capa.dentro.map((una) => cerrar(una, porDentro || !esElArray)) };
  };
  return cerrar(puesta, false);
}

function sinHuecos(molde: Tipo, tipo: Tipo, exacto: boolean): CapaPuesta {
  const datos = { molde: escribirTipo(molde), debajo: escribirTipo(tipo) };
  if (datos.molde === datos.debajo)
    return capa({ ...datos, encaje: 'igual', porque: 'Aquí no hay ningún hueco, y los dos dicen lo mismo.' });
  const pideMas = falta(cvDe(molde), cvDe(tipo));
  const mismos = escribirTipo(sinCv(molde)) === escribirTipo(sinCv(tipo));
  if (mismos && !exacto && falta(cvDe(tipo), cvDe(molde)).length === 0) {
    return capa({
      ...datos,
      encaje: 'igual',
      pideMas,
      porque: `El patrón pide además ${enLista(pideMas)}, y eso se puede añadir al convertir.`,
    });
  }
  return capa({
    ...datos,
    encaje: 'choca',
    porque: `Aquí el patrón no tiene ningún hueco: dice ${enTexto(molde)}, y debajo hay ${enTexto(tipo)}.`,
  });
}

const sinDeducir = (molde: Tipo, tipo: Tipo, porque: string, regla: string): CapaPuesta =>
  capa({ encaje: 'sin-deducir', molde: escribirTipo(molde), debajo: escribirTipo(tipo), porque, regla });

function porClase(molde: Tipo, tipo: Tipo, tablero: Tablero, exacto: boolean): CapaPuesta {
  if (molde.clase === 'puntero' && tipo.clase === 'puntero')
    return conCv(molde, tipo, exacto, () => [superponer(molde.a, tipo.a, tablero, exacto)]);
  if (molde.clase === 'referencia' && tipo.clase === 'referencia') {
    if (molde.valor !== tipo.valor) return distintas(molde, tipo, 'No son la misma clase de referencia.');
    return coincide(molde, tipo, [superponer(molde.a, tipo.a, tablero, exacto)]);
  }
  if (molde.clase === 'miembro' && tipo.clase === 'miembro') {
    const deQuien = tablero.huecos.has(molde.de)
      ? llenarHueco(
          { clase: 'parametro', nombre: molde.de, deClase: false, cv: [] },
          { clase: 'nombrado', nombre: tipo.de, clave: 'struct', completo: true, cv: [] },
          exacto,
        )
      : null;
    if (deQuien === null && molde.de !== tipo.de)
      return distintas(
        molde,
        tipo,
        `Uno apunta dentro de \`${molde.de}\` y el otro dentro de \`${tipo.de}\`.`,
      );
    return conCv(molde, tipo, exacto, () => [
      ...(deQuien === null ? [] : [deQuien]),
      superponer(molde.a, tipo.a, tablero, exacto),
    ]);
  }
  if (molde.clase === 'array' && tipo.clase === 'array') {
    const cuantos = losElementos(molde.limite, tipo.limite, tablero);
    if (cuantos.encaje === 'choca') return { ...cuantos, molde: signoDe(molde), debajo: signoDe(tipo) };
    return coincide(molde, tipo, [
      ...(cuantos.encaje === 'igual' ? [] : [cuantos]),
      superponer(molde.de, tipo.de, tablero, exacto),
    ]);
  }
  if (molde.clase === 'funcion' && tipo.clase === 'funcion') return deFuncion(molde, tipo, tablero, exacto);
  if (molde.clase === 'nombrado' && tipo.clase === 'nombrado')
    return conArgumentos(molde, tipo, tablero, exacto);
  return distintas(molde, tipo, 'No son el mismo tipo.');
}

function porQueCoinciden(molde: Tipo, tipo: Tipo): string {
  if (tipo.clase === 'funcion')
    return 'Las dos son funciones. Se compara lo que devuelve y lo que recibe cada una.';
  if (tipo.clase === 'array' && signoDe(molde) !== signoDe(tipo))
    return 'Los dos son arrays. Se compara cuántos elementos tienen y de qué son.';
  if (tipo.clase === 'nombrado')
    return `Las dos salen de \`${desglosar(tipo.nombre)?.plantilla ?? tipo.nombre}\`. Se comparan sus argumentos uno a uno.`;
  return `Los dos llevan \`${signoDe(tipo)}\` aquí. Se quita de los dos y se sigue por dentro.`;
}

const coincide = (molde: Tipo, tipo: Tipo, dentro: readonly CapaPuesta[], pideMas: Cv = []): CapaPuesta =>
  capa({
    encaje: 'coincide',
    molde: signoDe(molde),
    debajo: signoDe(tipo),
    pideMas,
    porque: porQueCoinciden(molde, tipo),
    dentro,
  });

const distintas = (molde: Tipo, tipo: Tipo, porque: string): CapaPuesta =>
  capa({ encaje: 'choca', molde: signoDe(molde), debajo: signoDe(tipo), porque });

/** Los calificadores de esta capa. Al tipo no le puede sobrar ninguno: el patrón no tiene dónde ponerlo. */
function conCv(molde: Tipo, tipo: Tipo, exacto: boolean, dentro: () => readonly CapaPuesta[]): CapaPuesta {
  const sobra = falta(cvDe(tipo), cvDe(molde));
  const pideMas = falta(cvDe(molde), cvDe(tipo));
  if (sobra.length > 0)
    return distintas(
      molde,
      tipo,
      `Debajo hay ${enLista(sobra)}, y en esta capa el patrón no lo tiene ni deja un hueco donde ponerlo.`,
    );
  if (exacto && pideMas.length > 0)
    return distintas(molde, tipo, `Aquí los tipos tienen que ser idénticos, y falta ${enLista(pideMas)}.`);
  return coincide(molde, tipo, dentro(), pideMas);
}

/** Los tipos con los que se cuentan los elementos de un array. Otro puede no llegar, o depender de otro hueco. */
const CUENTAN: ReadonlySet<string | null> = new Set([
  'int',
  'unsigned int',
  'long',
  'unsigned long',
  'long long',
  'unsigned long long',
]);

const noSeSabe = (datos: Pick<CapaPuesta, 'molde' | 'debajo'>, { nombre, tipo }: Hueco): CapaPuesta =>
  capa({
    ...datos,
    encaje: 'choca',
    limite: true,
    porque: `Esta mesa no sabe llenar \`${nombre}\`, que es ${tipo === null ? 'un valor' : `de tipo \`${tipo}\``}.`,
  });

function losElementos(
  molde: Extract<Tipo, { clase: 'array' }>['limite'],
  tipo: Extract<Tipo, { clase: 'array' }>['limite'],
  { huecos, leerArgumento }: Tablero,
): CapaPuesta {
  const datos = { molde: escribirLimite(molde), debajo: escribirLimite(tipo) };
  const hueco = typeof molde === 'string' ? huecos.get(molde) : undefined;
  if (typeof molde === 'string' && hueco !== undefined) {
    if (!CUENTAN.has(mismoEntero(hueco.tipo, leerArgumento))) return noSeSabe(datos, hueco);
    if (typeof tipo !== 'number')
      return capa({ ...datos, encaje: 'choca', porque: 'No se sabe cuántos elementos hay debajo.' });
    return capa({
      ...datos,
      encaje: 'hueco',
      porque: `El número de elementos es parte del tipo del array, así que también se deduce: ${tipo}.`,
      respuestas: [{ hueco: molde, valor: { clase: 'numero', numero: tipo }, posicion: null }],
    });
  }
  if (typeof molde === 'string' && nombraAlguno(molde, new Set(huecos.keys())))
    return capa({
      ...datos,
      encaje: 'sin-deducir',
      porque: `Habría que resolver \`${molde} = ${datos.debajo}\`, y el compilador no despeja ecuaciones.`,
      regla: '[temp.deduct.type] ¶5.3',
    });
  return datos.molde === datos.debajo
    ? capa({ ...datos, encaje: 'igual', porque: 'Tienen los mismos elementos.' })
    : capa({
        ...datos,
        encaje: 'choca',
        porque: `El patrón pide un array de ${datos.molde === '' ? 'tamaño sin decir' : datos.molde}, y debajo hay uno de ${datos.debajo === '' ? 'tamaño sin decir' : datos.debajo}.`,
      });
}

function deFuncion(molde: TipoFuncion, tipo: TipoFuncion, tablero: Tablero, exacto: boolean): CapaPuesta {
  const promesa = [...tablero.huecos.values()].find(({ nombre }) =>
    nombraAlguno(molde.noexcept, new Set([nombre])),
  );
  if (promesa !== undefined) return noSeSabe({ molde: signoDe(molde), debajo: signoDe(tipo) }, promesa);
  if (molde.variadica !== tipo.variadica)
    return distintas(molde, tipo, 'Solo una de las dos acaba en `...`.');
  if (
    falta(molde.cv, tipo.cv).length + falta(tipo.cv, molde.cv).length > 0 ||
    molde.referencia !== tipo.referencia
  )
    return distintas(
      molde,
      tipo,
      'Lo que llevan detrás de los paréntesis, que habla del objeto, no es lo mismo.',
    );
  if (molde.noLanza === true && tipo.noLanza !== true)
    return distintas(molde, tipo, 'El patrón pide una función `noexcept`, y esta puede lanzar.');
  if (exacto && molde.noLanza === false && tipo.noLanza === true)
    return distintas(molde, tipo, 'Aquí los tipos tienen que ser idénticos, y solo una es `noexcept`.');
  const devuelve =
    molde.devuelve === null || tipo.devuelve === null
      ? []
      : [superponer(molde.devuelve, tipo.devuelve, tablero, true)];
  const lista = enFila(
    molde.parametros.map(({ tipo: suyo, paquete }) => ({ molde: suyo, paquete })),
    tipo.parametros.map(({ tipo: suyo }) => suyo),
    (uno, otro) => superponer(uno, otro, tablero, true),
  );
  if (lista === null) return distintas(molde, tipo, 'No tienen el mismo número de parámetros.');
  return coincide(molde, tipo, [...devuelve, ...lista]);
}

/** Empareja por orden. Si el último del patrón es un paquete, se lleva todos los que queden. */
function enFila<Molde, Debajo>(
  moldes: readonly { readonly molde: Molde; readonly paquete: boolean }[],
  tipos: readonly Debajo[],
  poner: (molde: Molde, tipo: Debajo, posicion: number) => CapaPuesta,
): readonly CapaPuesta[] | null {
  const ultimo = moldes.at(-1);
  const sueltos = ultimo?.paquete === true ? moldes.slice(0, -1) : moldes;
  if (sueltos.some(({ paquete }) => paquete)) return [];
  if (tipos.length < sueltos.length || (ultimo?.paquete !== true && tipos.length > sueltos.length))
    return null;
  return tipos.map((tipo, posicion) => {
    const suelto = sueltos[posicion];
    if (suelto !== undefined) return poner(suelto.molde, tipo, posicion);
    const puesta = ultimo === undefined ? null : poner(ultimo.molde, tipo, posicion);
    if (puesta === null) throw new RangeError('Una fila más larga que su patrón');
    return enPaquete(puesta, posicion - sueltos.length);
  });
}

/** Las respuestas de esta capa son las del elemento `posicion` del paquete. */
export const enPaquete = (puesta: CapaPuesta, posicion: number): CapaPuesta => ({
  ...puesta,
  respuestas: puesta.respuestas.map((una) => ({ ...una, posicion })),
  dentro: puesta.dentro.map((suya) => enPaquete(suya, posicion)),
});

/** Con qué nombre se conoce ese tipo: `std::size_t` y `unsigned long` son el mismo. `null` si no se sabe. */
function mismoEntero(tipo: string | null, leer: LeerArgumento): string | null {
  const leido = tipo === null ? null : leer(tipo);
  return leido?.clase === 'tipo' && leido.tipo.clase === 'fundamental' ? leido.tipo.nombre : null;
}

/** `Caja<T>` sobre `Caja<int>`: la misma plantilla, y sus argumentos uno a uno. */
function conArgumentos(
  molde: Extract<Tipo, { clase: 'nombrado' }>,
  tipo: Extract<Tipo, { clase: 'nombrado' }>,
  tablero: Tablero,
  exacto: boolean,
): CapaPuesta {
  const [suyo, otro] = [desglosar(molde.nombre), desglosar(tipo.nombre)];
  if (suyo === null || suyo.plantilla !== otro?.plantilla || suyo.resto !== otro.resto) {
    if (!exacto && tablero.hereda?.(tipo) === true)
      return capa({
        encaje: 'choca',
        limite: true,
        molde: escribirTipo(molde),
        debajo: escribirTipo(tipo),
        porque: `${enTexto(tipo)} hereda de otra clase. Puede que encaje por ahí, y esta mesa no sigue la herencia.`,
      });
    return distintas(
      molde,
      tipo,
      `El patrón pide un \`${suyo?.plantilla ?? molde.nombre}\` con algo dentro, y debajo hay ${enTexto(tipo)}.`,
    );
  }
  const argumentos = enFila(
    suyo.argumentos.map((texto) => ({
      molde: texto.replace(/\s*\.\.\.$/u, ''),
      paquete: texto.endsWith('...'),
    })),
    otro.argumentos,
    (uno, dado, posicion) =>
      unArgumento(uno, dado, tablero, () => tablero.tipoDelNumero(suyo.plantilla, posicion)),
  );
  if (argumentos === null)
    return tablero.conOmision?.(suyo.plantilla) === true
      ? capa({
          encaje: 'choca',
          limite: true,
          molde: escribirTipo(molde),
          debajo: escribirTipo(tipo),
          porque: `\`${suyo.plantilla}\` tiene argumentos con valor por omisión, y esta mesa no los pone.`,
        })
      : distintas(molde, tipo, 'No llevan el mismo número de argumentos.');
  const sobra = falta(tipo.cv, molde.cv);
  const pideMas = falta(molde.cv, tipo.cv);
  if (sobra.length > 0 || (exacto && pideMas.length > 0))
    return distintas(molde, tipo, `No llevan los mismos calificadores: ${enLista([...sobra, ...pideMas])}.`);
  return capa({
    encaje: 'coincide',
    molde: `${suyo.plantilla}<…>`,
    debajo: `${suyo.plantilla}<…>`,
    pideMas,
    porque: `Las dos clases salen de \`${suyo.plantilla}\`. Se comparan sus argumentos.`,
    dentro: argumentos,
  });
}

function unArgumento(molde: string, dado: string, tablero: Tablero, suTipo: () => string | null): CapaPuesta {
  const { huecos, leerArgumento } = tablero;
  const datos = { molde, debajo: dado };
  const valor = leerArgumento(dado);
  const hueco = huecos.get(molde);
  if (hueco?.forma === 'valor') {
    const [pide, hay] = [mismoEntero(hueco.tipo, leerArgumento), mismoEntero(suTipo(), leerArgumento)];
    if (pide === null || hay === null) return noSeSabe(datos, hueco);
    if (pide !== hay)
      return capa({
        ...datos,
        encaje: 'choca',
        porque: `\`${molde}\` es de tipo \`${pide}\`, y el número de esa plantilla es de tipo \`${hay}\`. Para deducirlo tienen que ser el mismo.`,
        regla: '[temp.deduct.type] ¶20',
      });
    return valor?.clase === 'numero'
      ? capa({
          ...datos,
          encaje: 'hueco',
          porque: `El hueco se queda con el número: ${valor.numero}.`,
          respuestas: [{ hueco: molde, valor, posicion: null }],
        })
      : capa({ ...datos, encaje: 'choca', porque: `El patrón pide un número, y debajo hay \`${dado}\`.` });
  }
  const suyo = leerArgumento(molde);
  if (suyo?.clase === 'tipo' && valor?.clase === 'tipo')
    return superponer(suyo.tipo, valor.tipo, tablero, true);
  if (nombraAlguno(molde, new Set(huecos.keys())))
    return capa({
      ...datos,
      encaje: suyo?.clase === 'tipo' ? 'choca' : 'sin-deducir',
      porque:
        suyo?.clase === 'tipo'
          ? `El patrón pide un tipo, y debajo hay \`${dado}\`.`
          : 'Es una cuenta con el parámetro dentro, y el compilador no despeja ecuaciones.',
      regla: '[temp.deduct.type] ¶5.3',
    });
  const iguales = suyo !== null && valor !== null ? mismoValor(suyo, valor) : molde === dado;
  return capa({
    ...datos,
    encaje: iguales ? 'igual' : 'choca',
    porque: iguales ? 'Los dos dicen lo mismo.' : `El patrón dice \`${molde}\`, y debajo hay \`${dado}\`.`,
  });
}
