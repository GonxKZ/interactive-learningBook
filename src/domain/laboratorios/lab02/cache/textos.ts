/** Las frases de la mesa `lab02/cache`: qué va a pasar, qué ha pasado y por qué. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { bitsDe, conjuntosDe, partirDireccion, ubicar } from '../comun/cache.ts';
import type { ClaseDeFallo, Nivel, Procedencia, SucesoDeCache } from '../comun/cache.ts';
import { contar, enumerar, hexadecimal } from '../comun/palabras.ts';
import { datosPorLinea } from './datos.ts';
import { prepararPrograma } from './programas.ts';
import type { PasoDePrograma } from './programas.ts';
import type {
  AccesoEnCurso,
  AccionDeMesa,
  CarrilConfigurado,
  ConfiguracionDeMesa,
  EstadoDeCarril,
  Marca,
  Peticion,
} from './tipos.ts';

export const NOMBRE_DE_MARCA: Readonly<Record<Marca, string>> = {
  acierto: 'acierto',
  'primera-vez': 'fallo obligatorio',
  capacidad: 'fallo de capacidad',
  conflicto: 'fallo de conflicto',
  inclusion: 'fallo de inclusión',
};

const PORQUE_DEL_FALLO: Readonly<Record<ClaseDeFallo, string>> = {
  'primera-vez': 'Fallo obligatorio: esa línea no ha estado nunca aquí.',
  capacidad:
    'Fallo de capacidad: estuvo aquí, pero desde entonces han pasado más líneas de las que caben, y habría salido aunque pudiera ponerse en cualquier hueco.',
  conflicto:
    'Fallo de conflicto: estuvo aquí y la echó otra de su mismo conjunto. Si pudiera ponerse en cualquier hueco, seguiría dentro.',
  inclusion: 'Fallo de inclusión: estuvo aquí, y salió porque la echó un nivel de más abajo.',
};

/**
 * La caché con la que se decide la clase echa siempre la que lleva más sin usarse. Si la de verdad elige de
 * otra manera, la culpa de un fallo puede ser de esa elección aunque no haya conjuntos.
 */
const PORQUE_SIN_LRU: Readonly<Record<ClaseDeFallo, string>> = {
  ...PORQUE_DEL_FALLO,
  capacidad:
    'Fallo de capacidad: estuvo aquí, pero desde entonces han pasado más líneas de las que caben. También habría salido de una caché sin conjuntos que echara siempre la que lleva más tiempo sin usarse.',
  conflicto:
    'Fallo de conflicto: estuvo aquí y salió antes de tiempo. En una caché sin conjuntos que echara siempre la que lleva más tiempo sin usarse, seguiría dentro.',
};

export const codigo = (texto: string): string => `\`${texto}\``;

/** En una mesa con varios programas, cada frase dice de cuál habla. */
export function enSuCarril(nombre: string | null, texto: string): string {
  return nombre === null ? texto : `${nombre}: ${texto.charAt(0).toLowerCase()}${texto.slice(1)}`;
}

/** Cuántas cifras hexadecimales hacen falta para escribir cualquier dirección de un programa. */
export function cifrasDe({ programa, cache }: CarrilConfigurado): number {
  const [{ bytes, vias }] = cache.niveles;
  const tope = Math.max(prepararPrograma(programa).bytes, (2 * bytes) / vias);
  return Math.max(3, Math.ceil(Math.ceil(Math.log2(tope)) / 4));
}

export function nombreDelDato(
  configurado: CarrilConfigurado,
  celda: number | null,
  direccion: number,
): string {
  const nombre = celda === null ? undefined : prepararPrograma(configurado.programa).celdas[celda]?.nombre;
  return nombre === undefined
    ? `el byte ${codigo(hexadecimal(direccion, cifrasDe(configurado)))}`
    : codigo(nombre);
}

/** «de `a[2][0]` a `a[2][7]`», o `null` si en la línea no hay datos del programa. */
export function datosDeLaLinea({ programa, cache }: CarrilConfigurado, linea: number): string | null {
  const preparado = prepararPrograma(programa);
  const deLaLinea = datosPorLinea(preparado, cache.niveles[0].bytesPorLinea).get(linea) ?? [];
  const nombres = deLaLinea.flatMap((celda) => preparado.celdas[celda]?.nombre ?? []);
  const [primero] = nombres;
  const ultimo = nombres.at(-1);
  if (primero === undefined || ultimo === undefined) return null;
  return nombres.length === 1 ? codigo(primero) : `de ${codigo(primero)} a ${codigo(ultimo)}`;
}

/** Un valor como lo escribe el programa: un número, o una dirección si es un puntero. */
export function valorLegible(configurado: CarrilConfigurado, celda: number | null, valor: number): string {
  const esPuntero =
    celda !== null && prepararPrograma(configurado.programa).celdas[celda]?.esPuntero === true;
  return esPuntero ? codigo(hexadecimal(valor, cifrasDe(configurado))) : numeroEscrito(valor);
}

const nombreDelNivel = ({ cache }: CarrilConfigurado, nivel: number): string =>
  cache.niveles[nivel]?.nombre ?? '';

/** «la L2» o «la memoria». */
export const nombreDelSitio = (configurado: CarrilConfigurado, sitio: Procedencia): string =>
  sitio === 'memoria' ? 'la memoria' : `la ${nombreDelNivel(configurado, sitio)}`;

/** «de la L2», «del conjunto 3». */
const de = (nombre: string): string => `de ${nombre}`.replace(/^de el /u, 'del ');

/** «el conjunto 3 de la L1d», o «la L1d» si no está partida en conjuntos. */
function nombreDelConjunto(configurado: CarrilConfigurado, nivel: number, conjunto: number): string {
  const delNivel: Nivel | undefined = configurado.cache.niveles[nivel];
  const nombre = `la ${nombreDelNivel(configurado, nivel)}`;
  return delNivel !== undefined && conjuntosDe(delNivel) > 1
    ? `el conjunto ${conjunto} de ${nombre}`
    : nombre;
}

const ciclosDe = ({ latencias }: ConfiguracionDeMesa, desde: Procedencia): number =>
  latencias[desde === 'memoria' ? latencias.length - 1 : desde] ?? 0;

// ---------------------------------------------------------------------------------------------------
// Lo que ha pasado

export function contarPeticion(configurado: CarrilConfigurado, peticion: Peticion): string {
  const { tipo, direccion, celda, valor } = peticion;
  const [primero] = configurado.cache.niveles;
  const { linea, conjunto, desplazamiento } = partirDireccion(primero, direccion);
  const dato = nombreDelDato(configurado, celda, direccion);
  const enHexadecimal = codigo(hexadecimal(direccion, cifrasDe(configurado)));
  const donde = celda === null ? '' : `, en la dirección ${enHexadecimal}`;
  const inicio =
    tipo === 'lectura'
      ? `El núcleo pide ${dato}${donde}.`
      : `El núcleo va a escribir ${valorLegible(configurado, celda, valor ?? 0)} en ${dato}${donde}.`;
  const hayConjuntos = bitsDe(primero).indice > 0;
  return `${inicio} Es el byte ${desplazamiento} de la línea ${numeroEscrito(linea)}${
    hayConjuntos ? `, y esa línea solo puede estar en el conjunto ${conjunto}` : ''
  }.`;
}

function contarConsulta(
  configurado: CarrilConfigurado,
  { nivel, linea, conjunto, via, clase, para }: Extract<SucesoDeCache, { tipo: 'consulta' }>,
): string {
  const nombre = nombreDelNivel(configurado, nivel);
  const donde = nombreDelConjunto(configurado, nivel, conjunto);
  if (para === 'guardar') {
    return via === null
      ? `La línea ${linea} baja a la ${nombre}, que no la tenía.`
      : `La línea ${linea} baja a la ${nombre}, que tiene una copia atrasada en la vía ${via}.`;
  }
  if (via !== null) return `Está: la vía ${via} ${de(donde)} guarda la línea ${linea}. Acierto.`;
  const porques = configurado.cache.niveles[nivel]?.reemplazo === 'lru' ? PORQUE_DEL_FALLO : PORQUE_SIN_LRU;
  const porque = clase === null ? 'Es un fallo.' : porques[clase];
  return `En ${donde} no está la línea ${linea}. ${porque}`;
}

function contarEleccion(
  configurado: CarrilConfigurado,
  { nivel, conjunto, via, criterio }: Extract<SucesoDeCache, { tipo: 'eleccion' }>,
): string {
  const donde = nombreDelConjunto(configurado, nivel, conjunto);
  const seVa = `En ${donde} no queda sitio. Le toca salir a la vía ${via}`;
  switch (criterio) {
    case 'libre':
      return `En ${donde} está libre la vía ${via}, y ahí irá la línea.`;
    case 'lru':
      return `${seVa}, la que lleva más tiempo sin usarse.`;
    case 'fifo':
      return `${seVa}, la que llegó antes, se haya usado o no después.`;
    case 'arbol':
      return `${seVa}, la que señalan los bits del árbol.`;
    case 'azar':
      return `${seVa}, elegida por sorteo.`;
  }
}

function contarExpulsion(
  configurado: CarrilConfigurado,
  { nivel, linea, sucia }: Extract<SucesoDeCache, { tipo: 'expulsion' }>,
  { cache }: EstadoDeCarril,
): string {
  const { niveles } = configurado.cache;
  const debajo = niveles[nivel + 1];
  const bajaEntera = debajo !== undefined && 'inclusion' in debajo && debajo.inclusion === 'exclusiva';
  const sale = `La línea ${linea} sale de la ${nombreDelNivel(configurado, nivel)}`;
  if (sucia) return `${sale} sucia: tiene escrituras que aún no están en la memoria y no se pueden perder.`;
  if (bajaEntera) return `${sale}. La ${debajo.nombre} se queda con ella, por si vuelve a hacer falta.`;
  const quien = ubicar(configurado.cache, cache, nivel + 1, linea) === null ? 'memoria' : nivel + 1;
  return `${sale}. Basta con olvidarla, porque ${nombreDelSitio(configurado, quien)} tiene lo mismo.`;
}

function contarRelleno(
  configurado: CarrilConfigurado,
  { nivel, linea, via, desde }: Extract<SucesoDeCache, { tipo: 'relleno' }>,
): string {
  const [{ bytesPorLinea }] = configurado.cache.niveles;
  const nombre = nombreDelNivel(configurado, nivel);
  const datos = datosDeLaLinea(configurado, linea);
  const contenido = datos === null ? '' : `: ${datos}`;
  if (desde !== 'memoria' && desde < nivel) {
    return `La ${nombre} guarda en la vía ${via} la línea ${linea}, que acaba de echar la ${nombreDelNivel(configurado, desde)}.`;
  }
  return `Llega ${de(nombreDelSitio(configurado, desde))} la línea ${linea} entera, ${bytesPorLinea} bytes, a la vía ${via} de la ${nombre}${contenido}.`;
}

function contarEscritura(
  configurado: CarrilConfigurado,
  { nivel, linea, ensucia }: Extract<SucesoDeCache, { tipo: 'escritura' }>,
  carril: EstadoDeCarril,
  enCurso: AccesoEnCurso | null,
): string {
  const nombre = nombreDelNivel(configurado, nivel);
  const { celda = null, direccion = 0, valor = null } = enCurso?.peticion ?? {};
  if (nivel > 0 || valor === null || celda === null) {
    return `La ${nombre} pone al día su copia de la línea ${linea}.`;
  }
  const escrito = `Se escribe ${valorLegible(configurado, celda, valor)} en ${nombreDelDato(configurado, celda, direccion)}, dentro de la ${nombre}.`;
  if (!ensucia) return escrito;
  const enMemoria = carril.datos.memoria[celda] ?? 0;
  return enMemoria === valor
    ? `${escrito} La línea queda sucia.`
    : `${escrito} La línea queda sucia: en la memoria ese dato todavía vale ${valorLegible(configurado, celda, enMemoria)}.`;
}

function contarEnvio(
  configurado: CarrilConfigurado,
  { nivel, linea, hacia, motivo }: Extract<SucesoDeCache, { tipo: 'envio' }>,
): string {
  const nombre = nombreDelNivel(configurado, nivel);
  const destino = nombreDelSitio(configurado, hacia);
  switch (motivo) {
    case 'inmediata':
      return `Con escritura directa, lo que se escribe en la ${nombre} baja en el acto a ${destino}.`;
    case 'sin-reserva':
      return `La ${nombre} no trae la línea ${linea} para escribir en ella: la escritura sigue de largo hacia ${destino}.`;
    case 'expulsion':
      return hacia === 'memoria'
        ? `La línea ${linea} llega a la memoria con lo que se había escrito en ella.`
        : `La línea ${linea} baja a ${destino} con lo que se había escrito en ella.`;
  }
}

function contarFin(
  configuracion: ConfiguracionDeMesa,
  configurado: CarrilConfigurado,
  { ultimo, suma }: EstadoDeCarril,
): string {
  if (ultimo === null) return 'El acceso ha terminado.';
  const { peticion, desde, leido } = ultimo;
  const dato = nombreDelDato(configurado, peticion.celda, peticion.direccion);
  const cuesta = `${contar(ciclosDe(configuracion, desde), 'ciclo')}, porque ${
    peticion.tipo === 'lectura' ? 'el dato estaba en' : 'se ha resuelto en'
  } ${nombreDelSitio(configurado, desde)}`;
  if (peticion.tipo === 'escritura') return `La escritura en ${dato} ha terminado. Son ${cuesta}.`;
  const recibe =
    leido === null
      ? `El núcleo recibe ${dato}.`
      : `El núcleo recibe ${dato}, que vale ${valorLegible(configurado, peticion.celda, leido)}${
          peticion.efecto === 'sumar' || peticion.efecto === 'sumar-el-producto'
            ? `, y la suma llega a ${numeroEscrito(suma)}`
            : ''
        }.`;
  return `${recibe} Son ${cuesta}.`;
}

export function contarMovimiento(
  configuracion: ConfiguracionDeMesa,
  configurado: CarrilConfigurado,
  despues: EstadoDeCarril,
  movimiento: SucesoDeCache,
  enCurso: AccesoEnCurso | null,
): string {
  switch (movimiento.tipo) {
    case 'consulta':
      return contarConsulta(configurado, movimiento);
    case 'eleccion':
      return contarEleccion(configurado, movimiento);
    case 'expulsion':
      return contarExpulsion(configurado, movimiento, despues);
    case 'invalidacion': {
      const { nivel, linea, por } = movimiento;
      return `La ${nombreDelNivel(configurado, por)} va a echar la línea ${linea}, y la ${nombreDelNivel(configurado, nivel)} tiene que soltarla antes: no puede guardar nada que no esté también en la ${nombreDelNivel(configurado, por)}.`;
    }
    case 'subida':
      return `La ${nombreDelNivel(configurado, movimiento.nivel)} entrega la línea ${movimiento.linea} y se queda sin ella.`;
    case 'relleno':
      return contarRelleno(configurado, movimiento);
    case 'escritura':
      return contarEscritura(configurado, movimiento, despues, enCurso);
    case 'envio':
      return contarEnvio(configurado, movimiento);
    case 'fin':
      return contarFin(configuracion, configurado, despues);
  }
}

/** Tras una escritura, si la memoria la conoce ya o se ha quedado con el valor viejo. */
function dondeQuedaLoEscrito(
  configurado: CarrilConfigurado,
  { celda, valor }: Peticion,
  { memoria }: EstadoDeCarril['datos'],
  movimientos: readonly SucesoDeCache[],
): string {
  if (celda === null || valor === null) return '';
  if (movimientos.some((suceso) => suceso.tipo === 'envio' && suceso.motivo === 'inmediata')) {
    return ` Baja también a ${nombreDelSitio(configurado, configurado.cache.niveles.length > 1 ? 1 : 'memoria')}.`;
  }
  const enMemoria = memoria[celda] ?? 0;
  return enMemoria === valor
    ? ''
    : ` En la memoria todavía vale ${valorLegible(configurado, celda, enMemoria)}.`;
}

/** Un acceso entero en una o dos frases. */
export function contarAcceso(
  configuracion: ConfiguracionDeMesa,
  configurado: CarrilConfigurado,
  { ultimo, datos }: EstadoDeCarril,
  movimientos: readonly SucesoDeCache[],
): string {
  if (ultimo === null) return 'El acceso ha terminado.';
  const { peticion, marca, desde } = ultimo;
  const dato = nombreDelDato(configurado, peticion.celda, peticion.direccion);
  const verbo =
    peticion.tipo === 'lectura'
      ? 'lee'
      : `escribe ${valorLegible(configurado, peticion.celda, peticion.valor ?? 0)} en`;
  const cuesta = contar(ciclosDe(configuracion, desde), 'ciclo');
  const primero = nombreDelNivel(configurado, 0);
  const loEscrito = dondeQuedaLoEscrito(configurado, peticion, datos, movimientos);
  if (marca === 'acierto') return `El núcleo ${verbo} ${dato}. Está en la ${primero}: ${cuesta}.${loEscrito}`;
  const linea = Math.floor(peticion.direccion / configurado.cache.niveles[0].bytesPorLinea);
  const entra = movimientos.some((suceso) => suceso.tipo === 'relleno' && suceso.nivel === 0);
  const echada = movimientos.find(
    (suceso): suceso is Extract<SucesoDeCache, { tipo: 'expulsion' }> =>
      suceso.tipo === 'expulsion' && suceso.nivel === 0,
  );
  const llega = entra
    ? ` ${desde === 'memoria' ? 'De la memoria' : `De la ${nombreDelNivel(configurado, desde)}`} llega la línea ${linea} entera${
        echada === undefined ? '' : `, que ocupa el sitio de la ${echada.linea}`
      }.${
        echada?.sucia === true
          ? ` La ${echada.linea} baja a ${nombreDelSitio(configurado, configurado.cache.niveles.length > 1 ? 1 : 'memoria')} con lo que se había escrito en ella.`
          : ''
      }`
    : ` La escritura sigue de largo hasta ${nombreDelSitio(configurado, desde)}.`;
  return `El núcleo ${verbo} ${dato}. No está en la ${primero} (${NOMBRE_DE_MARCA[marca]}).${llega} Son ${cuesta}.${entra ? loEscrito : ''}`;
}

const CUANTOS_SE_NOMBRAN = 3;

/** Una vuelta del bucle: qué había que hacer, cuántos accesos, cuántos fallos y en qué datos. */
export function contarVuelta(
  configurado: CarrilConfigurado,
  antes: EstadoDeCarril,
  despues: EstadoDeCarril,
): string {
  const { pasos, tareas } = prepararPrograma(configurado.programa);
  const nuevas = despues.marcas.slice(antes.marcas.length);
  const primero = despues.empezados - nuevas.length;
  const fallan = nuevas.flatMap((marca, posicion) => {
    const paso = pasos[primero + posicion];
    return marca === 'acierto' || paso === undefined
      ? []
      : [nombreDelDato(configurado, paso.celda, paso.acceso.direccion)];
  });
  const cuantos = contar(nuevas.length, 'acceso');
  const ciclos = contar(despues.ciclos - antes.ciclos, 'ciclo');
  const tarea = tareas[pasos[primero]?.vuelta ?? 0] ?? 'seguir';
  const inicio = `Para ${tarea} ha hecho ${cuantos} en ${ciclos}`;
  if (fallan.length === 0) return `${inicio}, todos aciertos.`;
  const fallos = contar(fallan.length, 'fallo');
  const donde =
    fallan.length <= CUANTOS_SE_NOMBRAN
      ? `, en ${enumerar(fallan)}`
      : fallan.length === nuevas.length
        ? ', uno por acceso'
        : '';
  return `${inicio}, con ${fallos}${donde}.`;
}

// ---------------------------------------------------------------------------------------------------
// Lo que va a pasar

const loQueHara = (configurado: CarrilConfigurado, { acceso, celda }: PasoDePrograma): string =>
  `El núcleo ${acceso.tipo === 'lectura' ? 'lee' : 'escribe en'} ${nombreDelDato(configurado, celda, acceso.direccion)}`;

function describirSuceso(configurado: CarrilConfigurado, suceso: SucesoDeCache, { tipo }: Peticion): string {
  switch (suceso.tipo) {
    case 'consulta':
      return suceso.para === 'guardar'
        ? `La línea ${suceso.linea} baja a la ${nombreDelNivel(configurado, suceso.nivel)}`
        : `La ${nombreDelNivel(configurado, suceso.nivel)} busca la línea ${suceso.linea}`;
    case 'eleccion':
      return `La ${nombreDelNivel(configurado, suceso.nivel)} elige una vía`;
    case 'expulsion':
      return `La línea ${suceso.linea} sale de la ${nombreDelNivel(configurado, suceso.nivel)}`;
    case 'invalidacion':
      return `La ${nombreDelNivel(configurado, suceso.nivel)} suelta la línea ${suceso.linea}`;
    case 'subida':
      return `La ${nombreDelNivel(configurado, suceso.nivel)} entrega la línea ${suceso.linea}`;
    case 'relleno':
      return `La línea ${suceso.linea} entra en la ${nombreDelNivel(configurado, suceso.nivel)}`;
    case 'escritura':
      return `Se escribe en la línea ${suceso.linea} de la ${nombreDelNivel(configurado, suceso.nivel)}`;
    case 'envio':
      return `La escritura baja a ${nombreDelSitio(configurado, suceso.hacia)}`;
    case 'fin':
      return tipo === 'lectura' ? 'El núcleo recibe el dato' : 'La escritura termina';
  }
}

export function describirMovimiento(
  configurado: CarrilConfigurado,
  { enCurso }: EstadoDeCarril,
  pendiente: PasoDePrograma | null,
): string {
  const suceso = enCurso?.pendientes[0];
  if (enCurso !== null && suceso !== undefined) return describirSuceso(configurado, suceso, enCurso.peticion);
  return pendiente === null ? 'No queda nada por hacer' : loQueHara(configurado, pendiente);
}

export function describirAcceso(
  configurado: CarrilConfigurado,
  { enCurso }: EstadoDeCarril,
  pendiente: PasoDePrograma | null,
): string {
  if (enCurso !== null) return 'La caché termina el acceso que tiene a medias';
  return pendiente === null ? 'No queda nada por hacer' : loQueHara(configurado, pendiente);
}

export function describirVuelta(
  configurado: CarrilConfigurado,
  carril: EstadoDeCarril,
  pendiente: PasoDePrograma | null,
): string {
  if (carril.enCurso !== null || pendiente === null) return describirAcceso(configurado, carril, pendiente);
  const { pasos, tareas } = prepararPrograma(configurado.programa);
  const deLaVuelta = pasos.filter(({ vuelta }) => vuelta === pendiente.vuelta);
  return deLaVuelta.length === 1
    ? loQueHara(configurado, pendiente)
    : `Toca ${tareas[pendiente.vuelta] ?? 'seguir'}`;
}

export function describirPeticion(
  configurado: CarrilConfigurado,
  accion: Extract<AccionDeMesa, { readonly tipo: 'leer' | 'escribir' }>,
  celda: number | null,
): string {
  const { direccion } = accion;
  const donde =
    Number.isInteger(direccion) && direccion >= 0
      ? nombreDelDato(configurado, celda, direccion)
      : 'una dirección que no existe';
  return accion.tipo === 'leer'
    ? `Tú lees ${donde}`
    : `Tú escribes ${numeroEscrito(accion.valor)} en ${donde}`;
}
