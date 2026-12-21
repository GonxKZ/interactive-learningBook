/**
 * Datos planos: lo único que puede guardar el estado de un motor, sus acciones y su configuración.
 *
 * Un dato plano está hecho de objetos literales, listas, textos, números, enteros grandes, booleanos,
 * `null` e `undefined`. Se puede comparar, copiar con `structuredClone`, guardar y enviar a otro hilo
 * sin perder nada. Un `Map`, una fecha, una función o un objeto de una clase no cumplen alguna de esas
 * cuatro cosas, y por eso no se admiten.
 */

const IDENTIFICADOR = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;

function rutaDePropiedad(ruta: string, clave: string): string {
  return IDENTIFICADOR.test(clave) ? `${ruta}.${clave}` : `${ruta}[${JSON.stringify(clave)}]`;
}

function nombreDeClase(valor: object): string {
  const prototipo: unknown = Reflect.getPrototypeOf(valor);
  const constructor: unknown =
    typeof prototipo === 'object' && prototipo !== null ? Reflect.get(prototipo, 'constructor') : undefined;
  return typeof constructor === 'function' && constructor.name !== '' ? constructor.name : 'desconocida';
}

/** Qué le pasa a un valor que no puede formar parte de un dato plano, sin mirar dentro de él. */
function rechazo(valor: unknown): string | null {
  if (typeof valor === 'function') return 'es una función: aquí solo caben datos';
  if (typeof valor === 'symbol') return 'es un símbolo: usa un texto';
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return null;
  const prototipo: unknown = Reflect.getPrototypeOf(valor);
  if (prototipo === Object.prototype || prototipo === null) return null;
  if (valor instanceof Map || valor instanceof Set || valor instanceof WeakMap || valor instanceof WeakSet) {
    return `es un ${nombreDeClase(valor)}: usa una lista o un objeto`;
  }
  if (valor instanceof Date) return 'es un Date: guarda el instante como número';
  if (ArrayBuffer.isView(valor) || valor instanceof ArrayBuffer) {
    return `es un ${nombreDeClase(valor)}: usa una lista de números`;
  }
  return `es un objeto de la clase ${nombreDeClase(valor)}: usa un objeto literal`;
}

function esPosicion(clave: string, longitud: number): boolean {
  const posicion = Number(clave);
  return Number.isInteger(posicion) && posicion >= 0 && posicion < longitud && String(posicion) === clave;
}

/** Problemas de las claves de un objeto o una lista: las que se perderían o cambiarían al copiarlo. */
function defectosDeClaves(valor: object, ruta: string): string[] {
  const defectos: string[] = [];
  const longitud = Array.isArray(valor) ? valor.length : -1;
  let sueltas = false;
  for (const clave of Reflect.ownKeys(valor)) {
    if (typeof clave === 'symbol') {
      defectos.push(`«${ruta}» tiene una clave que es un símbolo`);
      continue;
    }
    if (longitud >= 0) {
      if (clave !== 'length' && !esPosicion(clave, longitud)) sueltas = true;
      continue;
    }
    const descripcion = Reflect.getOwnPropertyDescriptor(valor, clave);
    if (descripcion?.get !== undefined || descripcion?.set !== undefined) {
      defectos.push(`«${rutaDePropiedad(ruta, clave)}» se calcula al leerlo: guarda el valor`);
    } else if (descripcion?.enumerable === false) {
      defectos.push(`«${rutaDePropiedad(ruta, clave)}» no es enumerable y se perdería al copiarlo`);
    }
  }
  if (sueltas) defectos.unshift(`«${ruta}» es una lista con propiedades que no son posiciones`);
  return defectos;
}

/** Hijos de un objeto o una lista, con la ruta de cada uno. Las claves dudosas ya se han señalado. */
function hijos(valor: object, ruta: string): [string, unknown][] {
  if (Array.isArray(valor)) {
    return Array.from(valor, (hijo: unknown, posicion): [string, unknown] => [`${ruta}[${posicion}]`, hijo]);
  }
  return Object.keys(valor).flatMap((clave): [string, unknown][] => {
    const descripcion = Reflect.getOwnPropertyDescriptor(valor, clave);
    return descripcion !== undefined && 'value' in descripcion
      ? [[rutaDePropiedad(ruta, clave), descripcion.value]]
      : [];
  });
}

/**
 * Todo lo que impide que `dato` sea un dato plano, con la ruta en la que está cada cosa. `raiz` es el
 * nombre con el que empieza cada ruta: «estado», «accion».
 */
export function defectosDeDatoPlano(dato: unknown, raiz: string): string[] {
  const defectos: string[] = [];
  const abiertos = new Map<object, string>();
  const visitar = (valor: unknown, ruta: string): void => {
    const motivo = rechazo(valor);
    if (motivo !== null) {
      defectos.push(`«${ruta}» ${motivo}`);
      return;
    }
    if (typeof valor !== 'object' || valor === null) return;
    const antepasado = abiertos.get(valor);
    if (antepasado !== undefined) {
      defectos.push(`«${ruta}» vuelve a contener «${antepasado}»: un dato plano no tiene ciclos`);
      return;
    }
    defectos.push(...defectosDeClaves(valor, ruta));
    abiertos.set(valor, ruta);
    for (const [rutaDelHijo, hijo] of hijos(valor, ruta)) visitar(hijo, rutaDelHijo);
    abiertos.delete(valor);
  };
  visitar(dato, raiz);
  return defectos;
}

/** Lo que ya se sabe que es plano y no puede cambiar, porque está congelado hasta el fondo. */
const planosParaSiempre = new WeakSet<object>();

/** Si todas las claves son textos a la vista, con su valor guardado. */
function tieneClavesPlanas(valor: object): boolean {
  const claves = Object.keys(valor);
  const ocultas = Array.isArray(valor) ? 1 : 0;
  if (Reflect.ownKeys(valor).length !== claves.length + ocultas) return false;
  if (Array.isArray(valor)) return claves.every((clave) => esPosicion(clave, valor.length));
  return claves.every((clave) => {
    const descripcion = Reflect.getOwnPropertyDescriptor(valor, clave);
    return descripcion !== undefined && 'value' in descripcion;
  });
}

/**
 * Si `dato` es un dato plano: lo mismo que no tener ningún defecto, pero deprisa y sin decir por qué no.
 *
 * Lo que está congelado hasta el fondo se mira una sola vez. Como dos estados seguidos de un motor
 * comparten casi todo, de cada estado nuevo solo se mira lo que ha cambiado.
 */
export function esDatoPlano(dato: unknown): boolean {
  const abiertos: object[] = [];
  let fijo = true;
  const esPlano = (valor: unknown): boolean => {
    if (rechazo(valor) !== null) return false;
    if (typeof valor !== 'object' || valor === null || planosParaSiempre.has(valor)) return true;
    if (abiertos.includes(valor) || !tieneClavesPlanas(valor)) return false;
    const fijoFuera = fijo;
    fijo = Object.isFrozen(valor);
    abiertos.push(valor);
    const plano = Object.values(valor).every((hijo) => esPlano(hijo));
    abiertos.pop();
    if (plano && fijo) planosParaSiempre.add(valor);
    fijo = fijo && fijoFuera;
    return plano;
  };
  return esPlano(dato);
}

function claveDeNumero(numero: number): string {
  if (Number.isNaN(numero)) return 'N';
  return Object.is(numero, -0) ? '-0' : String(numero);
}

/** Por qué no se puede dar una clave: qué no es plano y en qué ruta, que solo se escribe si hace falta. */
function sinClave(pasos: readonly (string | number)[], motivo: (ruta: (hasta: number) => string) => string) {
  const ruta = (hasta: number): string =>
    pasos
      .slice(0, hasta)
      .reduce<string>(
        (texto, paso) => (typeof paso === 'number' ? `${texto}[${paso}]` : rutaDePropiedad(texto, paso)),
        'dato',
      );
  return new Error(`«${ruta(pasos.length)}» ${motivo(ruta)}`);
}

/**
 * Texto que identifica un dato plano: dos datos tienen la misma clave si y solo si son iguales, sin
 * importar el orden en que se escribieron las propiedades. Distingue `0` de `-0` y considera `NaN`
 * igual a sí mismo, como `Object.is`. Lanza un error si `dato` no es un dato plano.
 */
export function claveDe(dato: unknown): string {
  const abiertos: object[] = [];
  const pasos: (string | number)[] = [];
  const claveDelHijo = (paso: string | number, hijo: unknown): string => {
    pasos.push(paso);
    const suya = clave(hijo);
    pasos.pop();
    return suya;
  };
  const clave = (valor: unknown): string => {
    switch (typeof valor) {
      case 'undefined':
        return 'u';
      case 'boolean':
        return valor ? 't' : 'f';
      case 'number':
        return claveDeNumero(valor);
      case 'bigint':
        return `${valor}n`;
      case 'string':
        return JSON.stringify(valor);
      case 'function':
      case 'symbol':
      case 'object':
        break;
    }
    if (valor === null) return 'n';
    const motivo = rechazo(valor);
    if (motivo !== null || typeof valor !== 'object') throw sinClave(pasos, () => motivo ?? '');
    const antepasado = abiertos.indexOf(valor);
    if (antepasado !== -1) {
      throw sinClave(
        pasos,
        (ruta) => `vuelve a contener «${ruta(antepasado)}»: un dato plano no tiene ciclos`,
      );
    }
    abiertos.push(valor);
    const texto = Array.isArray(valor)
      ? `[${Array.from(valor, (hijo: unknown, posicion) => claveDelHijo(posicion, hijo)).join(',')}]`
      : `{${Object.keys(valor)
          .sort()
          .map((nombre) => `${JSON.stringify(nombre)}:${claveDelHijo(nombre, Reflect.get(valor, nombre))}`)
          .join(',')}}`;
    abiertos.pop();
    return texto;
  };
  return clave(dato);
}

/** Lo que ya está congelado hasta el fondo, que no hace falta volver a recorrer. */
const congelados = new WeakSet<object>();

/**
 * Congela `dato` y todo lo que contiene, para que cualquier intento de modificarlo falle en el acto.
 * Devuelve el mismo dato. Una lista de bytes (`Uint8Array`) no se puede congelar y se deja como está: no
 * es un dato plano, y eso ya lo señala quien la encuentre.
 */
export function congelar<Dato>(dato: Dato): Dato {
  const pendientes: unknown[] = [dato];
  while (pendientes.length > 0) {
    const valor = pendientes.pop();
    if ((typeof valor !== 'object' && typeof valor !== 'function') || valor === null) continue;
    if (congelados.has(valor)) continue;
    congelados.add(valor);
    if (ArrayBuffer.isView(valor)) continue;
    Object.freeze(valor);
    for (const clave of Reflect.ownKeys(valor)) {
      const descripcion = Reflect.getOwnPropertyDescriptor(valor, clave);
      if (descripcion !== undefined && 'value' in descripcion) pendientes.push(descripcion.value);
    }
  }
  return dato;
}

/** Copia de un dato plano que no comparte nada con él ni está congelada. */
export function copiar<Dato>(dato: Dato): Dato;
export function copiar(dato: unknown): unknown {
  if (Array.isArray(dato)) return dato.map((hijo: unknown) => copiar(hijo));
  if (typeof dato !== 'object' || dato === null) return dato;
  return Object.fromEntries(
    Object.entries(dato).map(([clave, hijo]: [string, unknown]) => [clave, copiar(hijo)]),
  );
}
