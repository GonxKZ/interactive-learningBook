/**
 * Motor de la mesa `lab02/cache`.
 *
 * Uno o varios programas leen y escriben sus datos, cada uno a través de su propia caché. Qué línea entra,
 * cuál sale y por qué falla cada acceso lo decide `comun/cache.ts`; aquí se reparte en movimientos, de uno
 * en uno, y se lleva la cuenta de los datos, de los registros del núcleo y de los ciclos.
 *
 * Con varios carriles, el siguiente en moverse es siempre el que va más atrasado en ciclos. Así, en cada
 * instante, todos han tenido el mismo tiempo y se ve hasta dónde ha llegado cada uno.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { acceder, aplicar, crearCache, defectosDeConfiguracion } from '../comun/cache.ts';
import type { ClaseDeFallo, SucesoDeCache } from '../comun/cache.ts';
import { contar } from '../comun/palabras.ts';
import { rastrearCambios } from '../comun/piezas.ts';
import { copiaDe, datosIniciales, datosPorLinea, seguirDatos } from './datos.ts';
import { invariantes } from './invariantes.ts';
import { examinar, piezas, piezasDelCarril } from './piezas.ts';
import { prepararPrograma } from './programas.ts';
import type { PasoDePrograma } from './programas.ts';
import {
  contarAcceso,
  contarMovimiento,
  contarPeticion,
  contarVuelta,
  describirAcceso,
  describirMovimiento,
  describirPeticion,
  describirVuelta,
  enSuCarril,
} from './textos.ts';
import type {
  AccesoEnCurso,
  AccionDeMesa,
  CarrilConfigurado,
  ConfiguracionDeMesa,
  EstadoDeCarril,
  EstadoDeMesa,
  Marca,
  Peticion,
  SucesoDeMesa,
} from './tipos.ts';

const BYTES_MINIMOS_POR_LINEA = 8;

/** Todo lo que impide usar una configuración, en frases que dicen qué cambiar. Vacío si vale. */
export function defectosDeMesa({ carriles, latencias }: ConfiguracionDeMesa): readonly string[] {
  return carriles.flatMap(({ cache }) => {
    const defectos = [...defectosDeConfiguracion(cache)];
    if (cache.niveles.some(({ bytesPorLinea }) => bytesPorLinea < BYTES_MINIMOS_POR_LINEA)) {
      defectos.push(
        `Las líneas tienen que medir ${BYTES_MINIMOS_POR_LINEA} bytes o más, para que quepa un dato entero.`,
      );
    }
    if (latencias.length !== cache.niveles.length + 1) {
      defectos.push('Hace falta una latencia por cada nivel y otra para la memoria.');
    }
    return defectos;
  });
}

function carrilVacio({ cache, programa }: CarrilConfigurado): EstadoDeCarril {
  const preparado = prepararPrograma(programa);
  const datos = datosIniciales(preparado, cache.niveles.length);
  return {
    empezados: 0,
    enCurso: null,
    ultimo: null,
    cache: crearCache(cache),
    datos,
    escrito: datos.memoria,
    suma: 0,
    guardado: 0,
    marcas: [],
    ciclos: 0,
  };
}

// ---------------------------------------------------------------------------------------------------
// Un carril, movimiento a movimiento

const pasoPendiente = (
  { programa }: CarrilConfigurado,
  { empezados }: EstadoDeCarril,
): PasoDePrograma | null => prepararPrograma(programa).pasos[empezados] ?? null;

function peticionDelPrograma({ acceso, celda, efecto }: PasoDePrograma, carril: EstadoDeCarril): Peticion {
  const { direccion, bytes } = acceso;
  const deLoQueEscribe = (): number | null => {
    switch (efecto) {
      case 'escribir-la-suma':
        return carril.suma;
      case 'escribir-lo-guardado':
        return carril.guardado;
      case 'sumar-lo-guardado-al-dato':
        return carril.suma + carril.guardado;
      case 'sumar':
      case 'empezar-la-suma-en-el-dato':
      case 'guardar':
      case 'guardar-y-poner-la-suma-a-cero':
      case 'sumar-el-producto':
        return null;
    }
  };
  const valor = deLoQueEscribe();
  return { tipo: valor === null ? 'lectura' : 'escritura', direccion, bytes, celda, efecto, valor };
}

function claseDe(sucesos: readonly SucesoDeCache[]): ClaseDeFallo | null {
  for (const suceso of sucesos) {
    if (suceso.tipo === 'consulta' && suceso.nivel === 0 && suceso.via === null) return suceso.clase;
  }
  return null;
}

/** El acceso empieza: la dirección llega a la caché. Lo que vaya a pasar se guarda para contarlo por partes. */
function empezar({ cache }: CarrilConfigurado, carril: EstadoDeCarril, peticion: Peticion): EstadoDeCarril {
  const { ocurrido } = acceder(cache, carril.cache, peticion);
  const enCurso: AccesoEnCurso = {
    peticion,
    pendientes: ocurrido.sucesos,
    desde: ocurrido.lineas.reduce<AccesoEnCurso['desde']>((_, { desde }) => desde, 0),
    clase: claseDe(ocurrido.sucesos),
  };
  return { ...carril, enCurso };
}

/** Lo que cambia en los registros del núcleo cuando le llega un dato. */
function recibir(
  carril: EstadoDeCarril,
  { efecto }: Peticion,
  leido: number,
): Pick<EstadoDeCarril, 'suma' | 'guardado'> {
  const { suma, guardado } = carril;
  switch (efecto) {
    case 'sumar':
      return { suma: suma + leido, guardado };
    case 'empezar-la-suma-en-el-dato':
      return { suma: leido, guardado };
    case 'guardar':
      return { suma, guardado: leido };
    case 'guardar-y-poner-la-suma-a-cero':
      return { suma: 0, guardado: leido };
    case 'sumar-el-producto':
      return { suma: suma + guardado * leido, guardado };
    case 'escribir-la-suma':
    case 'escribir-lo-guardado':
    case 'sumar-lo-guardado-al-dato':
    case null:
      return { suma, guardado };
  }
}

function terminar(
  configuracion: ConfiguracionDeMesa,
  configurado: CarrilConfigurado,
  carril: EstadoDeCarril,
  { peticion, desde, clase }: AccesoEnCurso,
): EstadoDeCarril {
  const { celda, tipo, valor } = peticion;
  const [{ bytesPorLinea }] = configurado.cache.niveles;
  const linea = Math.floor(peticion.direccion / bytesPorLinea);
  const deLaLinea = datosPorLinea(prepararPrograma(configurado.programa), bytesPorLinea).get(linea) ?? [];
  const leido =
    tipo === 'lectura' && celda !== null
      ? (copiaDe(carril.datos, 0, linea)?.valores[deLaLinea.indexOf(celda)] ?? null)
      : null;
  const marca: Marca = clase ?? 'acierto';
  const { latencias } = configuracion;
  return {
    ...carril,
    enCurso: null,
    ultimo: {
      peticion,
      marca,
      desde,
      leido,
      esperado: leido === null || celda === null ? null : (carril.escrito[celda] ?? null),
    },
    escrito:
      valor === null ? carril.escrito : carril.escrito.map((antes, i) => (i === celda ? valor : antes)),
    ...(leido === null ? {} : recibir(carril, peticion, leido)),
    marcas: [...carril.marcas, marca],
    ciclos: carril.ciclos + (latencias[desde === 'memoria' ? latencias.length - 1 : desde] ?? 0),
  };
}

/** El movimiento siguiente del acceso que está en curso. */
function mover(
  configuracion: ConfiguracionDeMesa,
  configurado: CarrilConfigurado,
  carril: EstadoDeCarril,
): { readonly carril: EstadoDeCarril; readonly movimiento: SucesoDeCache | null } {
  const { enCurso } = carril;
  const [movimiento, ...pendientes] = enCurso?.pendientes ?? [];
  if (enCurso === null || movimiento === undefined) return { carril, movimiento: null };
  const { cache, programa } = configurado;
  const { celda, valor } = enCurso.peticion;
  const movido: EstadoDeCarril = {
    ...carril,
    cache: aplicar(cache, carril.cache, movimiento),
    datos: seguirDatos(
      carril.datos,
      movimiento,
      datosPorLinea(prepararPrograma(programa), cache.niveles[0].bytesPorLinea),
      celda === null || valor === null ? null : { celda, valor },
    ),
    enCurso: { ...enCurso, pendientes },
  };
  return {
    carril: movimiento.tipo === 'fin' ? terminar(configuracion, configurado, movido, enCurso) : movido,
    movimiento,
  };
}

/** Termina el acceso en curso o, si no hay ninguno, hace entero el siguiente del programa. */
function hacerUnAcceso(
  configuracion: ConfiguracionDeMesa,
  configurado: CarrilConfigurado,
  carril: EstadoDeCarril,
): { readonly carril: EstadoDeCarril; readonly movimientos: readonly SucesoDeCache[] } {
  const pendiente = pasoPendiente(configurado, carril);
  let actual = carril;
  if (actual.enCurso === null && pendiente !== null) {
    actual = empezar(
      configurado,
      { ...carril, empezados: carril.empezados + 1 },
      peticionDelPrograma(pendiente, carril),
    );
  }
  const movimientos: SucesoDeCache[] = [];
  for (;;) {
    const { carril: despues, movimiento } = mover(configuracion, configurado, actual);
    if (movimiento === null) return { carril: actual, movimientos };
    actual = despues;
    movimientos.push(movimiento);
  }
}

// ---------------------------------------------------------------------------------------------------
// La mesa

/** A qué carril le toca: al que tiene un acceso a medias o al que va más atrasado. `null` si han acabado. */
export function turno({ configuracion, carriles }: EstadoDeMesa): number | null {
  const aMedias = carriles.findIndex(({ enCurso }) => enCurso !== null);
  if (aMedias !== -1) return aMedias;
  let atrasado: number | null = null;
  carriles.forEach((carril, indice) => {
    const configurado = configuracion.carriles[indice];
    if (configurado === undefined || pasoPendiente(configurado, carril) === null) return;
    if (atrasado === null || carril.ciclos < (carriles[atrasado]?.ciclos ?? 0)) atrasado = indice;
  });
  return atrasado;
}

const cambiarCarril = (estado: EstadoDeMesa, indice: number, carril: EstadoDeCarril): EstadoDeMesa => ({
  ...estado,
  carriles: estado.carriles.map((otro, posicion) => (posicion === indice ? carril : otro)),
});

const rastreadores = new Map<number, ReturnType<typeof rastrearCambios<EstadoDeMesa>>>();

/** Las piezas de un carril que cambian. Las de los demás no hace falta mirarlas: solo se ha movido él. */
function queCambia(indice: number, antes: EstadoDeMesa, despues: EstadoDeMesa): readonly IdPieza[] {
  const suyas = { piezas: (estado: EstadoDeMesa) => piezasDelCarril(estado, indice), examinar };
  const rastreador = rastreadores.get(indice) ?? rastrearCambios(suyas, ({ carriles }) => carriles[indice]);
  rastreadores.set(indice, rastreador);
  return rastreador(antes, despues);
}

interface Paso {
  readonly tipo: SucesoDeMesa['tipo'];
  readonly texto: string;
  readonly movimientos?: readonly SucesoDeCache[];
}

function contado(
  antes: EstadoDeMesa,
  indice: number,
  carril: EstadoDeCarril,
  { tipo, texto, movimientos = [] }: Paso,
): { readonly estado: EstadoDeMesa; readonly sucesos: readonly SucesoDeMesa[] } {
  const estado = cambiarCarril(antes, indice, carril);
  const nombre = antes.carriles.length > 1 ? (antes.configuracion.carriles[indice]?.nombre ?? null) : null;
  return {
    estado,
    sucesos: [
      {
        tipo,
        carril: indice,
        texto: enSuCarril(nombre, texto),
        movimientos,
        piezas: queCambia(indice, antes, estado),
      },
    ],
  };
}

const noProcede = (
  estado: EstadoDeMesa,
  carril: number | null,
  texto: string,
): { readonly estado: EstadoDeMesa; readonly sucesos: readonly SucesoDeMesa[] } => ({
  estado,
  sucesos: [{ tipo: 'no-procede', carril, texto, movimientos: [], piezas: [] }],
});

type Transicion = ReturnType<typeof noProcede>;

const HA_TERMINADO = 'El programa ya ha hecho todos sus accesos.';

function avanzar(estado: EstadoDeMesa, tipo: 'movimiento' | 'acceso' | 'vuelta'): Transicion {
  const indice = turno(estado);
  if (indice === null) return noProcede(estado, null, HA_TERMINADO);
  const { configuracion } = estado;
  const configurado = configuracion.carriles[indice];
  const carril = estado.carriles[indice];
  if (configurado === undefined || carril === undefined) return noProcede(estado, indice, HA_TERMINADO);
  const pendiente = pasoPendiente(configurado, carril);

  if (tipo === 'movimiento') {
    if (carril.enCurso === null && pendiente !== null) {
      const peticion = peticionDelPrograma(pendiente, carril);
      const empezado = empezar(configurado, { ...carril, empezados: carril.empezados + 1 }, peticion);
      return contado(estado, indice, empezado, {
        tipo: 'peticion',
        texto: contarPeticion(configurado, peticion),
      });
    }
    const { carril: despues, movimiento } = mover(configuracion, configurado, carril);
    if (movimiento === null) return noProcede(estado, indice, HA_TERMINADO);
    return contado(estado, indice, despues, {
      tipo: 'movimiento',
      texto: contarMovimiento(configuracion, configurado, despues, movimiento, carril.enCurso),
      movimientos: [movimiento],
    });
  }

  let { carril: despues, movimientos } = hacerUnAcceso(configuracion, configurado, carril);
  if (tipo === 'acceso') {
    return contado(estado, indice, despues, {
      tipo: 'acceso',
      texto: contarAcceso(configuracion, configurado, despues, movimientos),
      movimientos,
    });
  }
  const vuelta = pendiente?.vuelta;
  while (vuelta !== undefined && pasoPendiente(configurado, despues)?.vuelta === vuelta) {
    const otro = hacerUnAcceso(configuracion, configurado, despues);
    despues = otro.carril;
    movimientos = [...movimientos, ...otro.movimientos];
  }
  return contado(estado, indice, despues, {
    tipo: 'vuelta',
    texto:
      despues.marcas.length - carril.marcas.length === 1
        ? contarAcceso(configuracion, configurado, despues, movimientos)
        : contarVuelta(configurado, carril, despues),
    movimientos,
  });
}

/** El dato del programa que ocupa una dirección, por su posición. */
function celdaEn({ programa }: CarrilConfigurado, direccion: number): number | null {
  const celda = prepararPrograma(programa).celdas.findIndex(
    (dato) => direccion >= dato.direccion && direccion < dato.direccion + dato.bytes,
  );
  return celda === -1 ? null : celda;
}

/** Direcciones que admite un carril: las que se escriben con los bits que se enseñan. */
export function direccionesDe({ programa, cache }: CarrilConfigurado): number {
  const [{ bytes, vias }] = cache.niveles;
  const hasta = Math.max(prepararPrograma(programa).bytes, (2 * bytes) / vias);
  return 2 ** Math.ceil(Math.log2(hasta));
}

function pedir(
  estado: EstadoDeMesa,
  accion: Extract<AccionDeMesa, { readonly tipo: 'leer' | 'escribir' }>,
): Transicion {
  const { configuracion } = estado;
  const configurado = configuracion.carriles[accion.carril];
  const carril = estado.carriles[accion.carril];
  if (configurado === undefined || carril === undefined) {
    return noProcede(estado, null, `No hay ningún programa con el número ${accion.carril + 1}.`);
  }
  if (carril.enCurso !== null) {
    return noProcede(
      estado,
      accion.carril,
      'La caché aún está con el acceso anterior. Déjala terminar y pide otro.',
    );
  }
  const tope = direccionesDe(configurado);
  const { direccion } = accion;
  if (!Number.isInteger(direccion) || direccion < 0 || direccion >= tope) {
    return noProcede(
      estado,
      accion.carril,
      `Esa dirección no existe aquí: van de 0 a ${numeroEscrito(tope - 1)}, sin decimales.`,
    );
  }
  const celda = celdaEn(configurado, direccion);
  const { celdas } = prepararPrograma(configurado.programa);
  const dato = celda === null ? undefined : celdas[celda];
  let peticion: Peticion = { tipo: 'lectura', direccion, bytes: 1, celda, efecto: null, valor: null };
  if (accion.tipo === 'escribir') {
    if (dato === undefined) {
      return noProcede(
        estado,
        accion.carril,
        'En esa dirección no hay ningún dato del programa en el que escribir.',
      );
    }
    if (dato.esPuntero) {
      return noProcede(
        estado,
        accion.carril,
        `\`${dato.nombre}\` guarda una dirección. Si la cambias, el programa se irá a leer donde no debe.`,
      );
    }
    if (!Number.isSafeInteger(accion.valor)) {
      return noProcede(estado, accion.carril, 'En ese dato solo cabe un número entero.');
    }
    const limite = 2 ** (8 * dato.bytes - 1);
    if (accion.valor < -limite || accion.valor >= limite) {
      return noProcede(
        estado,
        accion.carril,
        `En ${contar(dato.bytes, 'byte')} no cabe ese número: van de ${numeroEscrito(-limite)} a ${numeroEscrito(limite - 1)}.`,
      );
    }
    peticion = {
      ...peticion,
      tipo: 'escritura',
      direccion: dato.direccion,
      bytes: dato.bytes,
      valor: accion.valor,
    };
  }
  const empezado = empezar(configurado, carril, peticion);
  if (configuracion.ritmo === 'movimiento') {
    return contado(estado, accion.carril, empezado, {
      tipo: 'peticion',
      texto: contarPeticion(configurado, peticion),
    });
  }
  const { carril: despues, movimientos } = hacerUnAcceso(configuracion, configurado, empezado);
  return contado(estado, accion.carril, despues, {
    tipo: 'acceso',
    texto: contarAcceso(configuracion, configurado, despues, movimientos),
    movimientos,
  });
}

function describir(accion: AccionDeMesa, estado: EstadoDeMesa): string {
  const { configuracion, carriles } = estado;
  const indice = accion.tipo === 'leer' || accion.tipo === 'escribir' ? accion.carril : turno(estado);
  const configurado = indice === null ? undefined : configuracion.carriles[indice];
  const carril = indice === null ? undefined : carriles[indice];
  if (configurado === undefined || carril === undefined) return 'No queda nada por hacer';
  const nombre = carriles.length > 1 ? configurado.nombre : null;
  if (accion.tipo === 'leer' || accion.tipo === 'escribir') {
    return enSuCarril(nombre, describirPeticion(configurado, accion, celdaEn(configurado, accion.direccion)));
  }
  const pendiente = pasoPendiente(configurado, carril);
  if (accion.tipo === 'movimiento') {
    return enSuCarril(nombre, describirMovimiento(configurado, carril, pendiente));
  }
  return enSuCarril(
    nombre,
    accion.tipo === 'acceso'
      ? describirAcceso(configurado, carril, pendiente)
      : describirVuelta(configurado, carril, pendiente),
  );
}

export const motorDeCache: Motor<ConfiguracionDeMesa, EstadoDeMesa, AccionDeMesa, SucesoDeMesa> = {
  id: 'lab02/cache',
  iniciar: (configuracion) => {
    const defectos = defectosDeMesa(configuracion);
    if (defectos.length > 0) throw new RangeError(defectos.join(' '));
    return { configuracion, carriles: configuracion.carriles.map(carrilVacio) };
  },
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'movimiento':
      case 'acceso':
      case 'vuelta':
        return avanzar(estado, accion.tipo);
      case 'leer':
      case 'escribir':
        return pedir(estado, accion);
    }
  },
  siguiente: (estado) => (turno(estado) === null ? null : { tipo: estado.configuracion.ritmo }),
  describir,
  reloj: {
    // Mientras quede alguien corriendo, el tiempo es el del más atrasado: hasta ahí han llegado todos.
    momento: (estado) => {
      const indice = turno(estado);
      const ciclos = estado.carriles.map((carril) => carril.ciclos);
      return indice === null ? Math.max(...ciclos) : (ciclos[indice] ?? 0);
    },
    describir: (ciclos) => `ciclo ${numeroEscrito(ciclos)}`,
  },
  narrar: ({ texto, piezas: citadas }) => ({ texto, piezas: citadas }),
  piezas,
  examinar,
  invariantes,
};
