/**
 * Lo que se puede señalar: los archivos y sus secciones, el guion y sus nombres, las dos memorias, el procesador y
 * las variables.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { enFlash, FLASH, simboloDe, SRAM, variables } from './arranque.ts';
import type { Particula } from './arranque.ts';
import { deLaFlash, deLaSram, enOtroSitio, memoriaDe, seccionEn, sitioDe } from './colocadas.ts';
import type { ConId } from './colocadas.ts';
import type { SeccionColocada, Simbolo } from './enlace.ts';
import type { Estado } from './estado.ts';
import { leerGuion } from './guion.ts';
import { bytes, enHexadecimal, idsDe, medida } from './rotulos.ts';
import { estaEncendido, objetosVivos, trozosDe, trozosEn, trozoVivo } from './trozos.ts';

const QUE_ES: Readonly<Record<string, string>> = {
  '.vectores': 'La tabla de vectores. El procesador lee sus dos primeras palabras al salir del reinicio.',
  '.text': 'Las instrucciones de todas las funciones.',
  '.rodata': 'Los datos que no cambian nunca, como las tablas con `const`.',
  '.data': 'Las variables que empiezan con un valor distinto de cero.',
  '.bss': 'Las variables que empiezan en cero. En la flash no hay nada suyo.',
};
const OTRA = 'Una sección con un nombre que has elegido tú. Lleva lo que diga su línea del guion.';

function seccionViva(
  { id, seccion }: ConId,
  padre: IdPieza,
  direccion: number,
  partes: readonly IdPieza[],
  relaciones: readonly RelacionViva[],
): PiezaViva {
  const { nombre, vma, lma, tamano, entradas } = seccion;
  const archivos = [...new Set(entradas.map(({ entrada }) => entrada.archivo))];
  return {
    id,
    padre,
    nombre: `Sección \`${nombre}\``,
    categoria: 'observacion',
    termino: 'seccion',
    valor: `${bytes(tamano)} en ${enHexadecimal(direccion)}`,
    explicacion: QUE_ES[nombre] ?? OTRA,
    cifras: [
      medida('VMA', enHexadecimal(vma)),
      medida('LMA', enHexadecimal(lma)),
      medida('Viene de', archivos.length === 0 ? 'ningún archivo' : archivos.join(', ')),
    ],
    partes,
    relaciones,
  };
}

/** La copia que viaja en la flash apunta a la sección que vive en la SRAM. */
function seCopiaEn(estado: Estado, seccion: SeccionColocada): readonly RelacionViva[] {
  const destino = deLaSram(estado).find((otra) => otra.seccion === seccion);
  if (destino === undefined) return [];
  const explicacion = 'Estos bytes viajan aquí, y el arranque los tiene que llevar a la SRAM.';
  return [{ tipo: 'alimenta', hacia: destino.id, explicacion }];
}

/** Al salir del reinicio, el procesador lee dos palabras de donde empieza la flash. */
function laLeeElProcesador({ registros }: Estado, seccion: SeccionColocada): readonly RelacionViva[] {
  if (registros === null || seccion.lma !== FLASH.desde) return [];
  const explicacion = 'De aquí ha leído dónde empieza la pila y a qué función saltar.';
  return [{ tipo: 'alimenta', hacia: 'procesador', explicacion }];
}

const numero = (valor: number | null): string => (valor === null ? 'ruido' : `${valor}`);
const particula = ({ x, v }: Particula): string =>
  x === null && v === null ? 'ruido' : `casilla ${numero(x)}, sentido ${numero(v)}`;

const VARIABLES = ['caja', 'pasos', 'huella'] as const;
const PARTICULAS = [0, 1, 2, 3].map((i): IdPieza => `caja/${i}`);

/** La sección en la que vive una variable. Si no está dibujada en su sitio, vale la copia que lleva sus bytes. */
function dondeVive(estado: Estado, direccion: number): IdPieza {
  const aqui = seccionEn(estado, direccion);
  if (aqui !== null) return aqui.id;
  const suya = [...deLaFlash(estado), ...enOtroSitio(estado)].find(
    ({ seccion: { vma, tamano } }) => direccion >= vma && direccion < vma + tamano,
  );
  return suya?.id ?? memoriaDe(direccion) ?? 'sram';
}

/** Las variables, desde que hay corriente. Antes de eso, la SRAM no tiene nada que enseñar. */
function variablesVivas(estado: Estado): readonly PiezaViva[] {
  const { enlace, escrito, final } = estado;
  if (enlace === null || !estaEncendido(estado)) return [];
  const { caja, pasos } = final ?? variables(enlace, escrito);
  const donde = (nombre: string): Pick<PiezaViva, 'padre' | 'cifras'> => {
    const direccion = simboloDe(enlace, nombre) ?? 0;
    return {
      padre: dondeVive(estado, direccion),
      cifras: [medida('Está en', enHexadecimal(direccion))],
    };
  };
  const conocidas = caja.filter(({ x, v }) => x !== null && v !== null).length;
  return [
    {
      id: 'caja',
      nombre: 'La variable `caja`',
      valor: conocidas === caja.length ? caja.map(({ x }) => numero(x)).join(', ') : 'ruido',
      explicacion: 'Las cuatro partículas. `main` espera encontrarlas en las casillas 0, 3, 7 y 9.',
      ...donde('caja'),
      partes: PARTICULAS,
      relaciones: [],
    },
    ...caja.map((una, i): PiezaViva => ({
      id: `caja/${i}`,
      padre: 'caja',
      nombre: `Partícula ${i}`,
      valor: particula(una),
      explicacion: 'Dos números de cuatro bytes: la casilla, de la 0 a la 9, y el sentido, que es 1 o −1.',
      partes: [],
      relaciones: [],
    })),
    {
      id: 'pasos',
      nombre: 'La variable `pasos`',
      valor: numero(pasos),
      explicacion: 'Cuántos pasos lleva dados `main`. Tiene que empezar en 0.',
      ...donde('pasos'),
      partes: [],
      relaciones: [],
    },
    {
      id: 'huella',
      nombre: 'La variable `huella`',
      valor: huella(estado),
      explicacion: 'Lo que deja el programa al acabar. Con la caja bien puesta y diez pasos, 0x3bd5f.',
      ...donde('huella'),
      partes: [],
      relaciones: [],
    },
  ];
}

function huella({ enlace, escrito, final }: Estado): string {
  if (final !== null) return final.huella === null ? 'no se puede saber' : `0x${final.huella.toString(16)}`;
  const en = enlace === null ? null : simboloDe(enlace, 'huella');
  const { ceros } = escrito;
  return en !== null && ceros !== null && en >= ceros.desde && en < ceros.hasta ? '0' : 'ruido';
}

const EN_QUE_ESTA: Readonly<Record<Estado['fase']['tipo'], string>> = {
  escrito: 'sin enlazar',
  colocando: 'enlazando',
  enlazado: 'enlaza',
  'no-enlaza': 'no enlaza',
  grabado: 'enlaza',
  leida: 'enlaza',
  copiada: 'enlaza',
  borrada: 'enlaza',
  'en-marcha': 'enlaza',
  perdido: 'enlaza',
};

const ordenados = ({ enlace, fase }: Estado): readonly Simbolo[] =>
  enlace === null || fase.tipo === 'colocando'
    ? []
    : enlace.simbolos.toSorted((uno, otro) => uno.valor - otro.valor || (uno.nombre < otro.nombre ? -1 : 1));

/** Los nombres que se crean dentro de cada sección, según el texto del guion. */
export function nombresDeCadaSeccion({ configuracion }: Estado): ReadonlyMap<string, string> {
  const guion = leerGuion(configuracion.guion);
  if ('clase' in guion) return new Map();
  return new Map(
    guion.ordenes.flatMap((orden) =>
      orden.tipo === 'salida'
        ? orden.dentro.flatMap((una) => (una.tipo === 'asignar' ? [[una.nombre, orden.nombre] as const] : []))
        : [],
    ),
  );
}

/**
 * Adónde señala un nombre. El que marca el final de una sección vale la dirección de la siguiente, pero es de la
 * suya.
 */
function aQueSenala(estado: Estado, { valor }: Simbolo, suya: string | undefined): readonly RelacionViva[] {
  const propia = [...deLaSram(estado), ...deLaFlash(estado), ...enOtroSitio(estado)].find(
    (una) =>
      una.seccion.nombre === suya && valor >= sitioDe(una) && valor <= sitioDe(una) + una.seccion.tamano,
  );
  const seccion = propia ?? seccionEn(estado, valor);
  if (seccion !== null) {
    const explicacion = 'Es una dirección de esta sección.';
    return [{ tipo: 'apunta', hacia: seccion.id, explicacion }];
  }
  const memoria = memoriaDe(valor);
  const explicacion = 'Es una dirección de esta memoria, y ahí no hay ninguna sección.';
  return memoria === null ? [] : [{ tipo: 'apunta', hacia: memoria, explicacion }];
}

/** Los nombres que ha creado el enlazador, por orden de dirección, con el identificador de su pieza. */
export function nombresConId(estado: Estado): readonly { readonly id: IdPieza; readonly simbolo: Simbolo }[] {
  const nombres = ordenados(estado);
  const ids = idsDe(
    'nombre',
    nombres.map(({ nombre }) => nombre),
  );
  return nombres.flatMap((simbolo, i) => {
    const id = ids[i];
    return id === undefined ? [] : [{ id, simbolo }];
  });
}

function guionYNombres(estado: Estado): readonly PiezaViva[] {
  const nombres = nombresConId(estado);
  const lineas = estado.configuracion.guion.split('\n').length;
  const duenas = nombresDeCadaSeccion(estado);
  return [
    {
      id: 'guion',
      padre: null,
      nombre: 'Guion de enlazado',
      ingles: 'linker script',
      categoria: 'implementacion',
      termino: 'guion-de-enlazado',
      valor: EN_QUE_ESTA[estado.fase.tipo],
      explicacion:
        'Dice qué memorias tiene el chip y en cuál va cada sección. Los nombres los usa el arranque.',
      cifras: [medida('Ocupa', lineas === 1 ? '1 línea' : `${lineas} líneas`)],
      cita: { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' },
      partes: nombres.map(({ id }) => id),
      relaciones: [],
    },
    ...nombres.map(({ id, simbolo }): PiezaViva => ({
      id,
      padre: 'guion',
      nombre: `Nombre \`${simbolo.nombre}\``,
      valor: enHexadecimal(simbolo.valor),
      explicacion: 'Un nombre y una dirección. No ocupa memoria en el chip.',
      partes: [],
      relaciones: aQueSenala(estado, simbolo, duenas.get(simbolo.nombre)),
    })),
  ];
}

const llenas = (secciones: readonly ConId[]): number =>
  secciones.reduce((suma, { seccion }) => suma + seccion.tamano, 0);

function memorias(estado: Estado): readonly PiezaViva[] {
  const flash = deLaFlash(estado);
  const sram = deLaSram(estado);
  const fuera = enOtroSitio(estado);
  const vivas = variablesVivas(estado);
  const trozos = trozosDe(estado);
  /** Lo que hay dentro de una sección o suelto en una memoria. */
  const dentroDe = (id: IdPieza): readonly IdPieza[] => [
    ...trozosEn(trozos, id).map((trozo) => trozo.id),
    ...VARIABLES.filter((variable) => vivas.some((pieza) => pieza.id === variable && pieza.padre === id)),
  ];
  const otroSitio: PiezaViva = {
    id: 'fuera',
    padre: null,
    nombre: 'Donde el chip no tiene memoria',
    valor: bytes(llenas(fuera)),
    explicacion:
      'El guion manda estas secciones a direcciones en las que este chip no tiene nada, y el enlazador se lo cree.',
    partes: fuera.map(({ id }) => id),
    relaciones: [],
  };
  return [
    {
      id: 'flash',
      padre: null,
      nombre: 'Flash',
      categoria: 'implementacion',
      termino: 'memoria-flash',
      valor: flash.length === 0 ? 'vacía' : `ocupados ${bytes(llenas(flash))} de ${FLASH.cuantos}`,
      explicacion: 'Lo que se graba en el chip. Sigue ahí al apagarlo.',
      cifras: [
        { nombre: 'Empieza en', valor: enHexadecimal(FLASH.desde), categoria: 'implementacion' },
        { nombre: 'Mide', valor: '128 KiB', categoria: 'implementacion' },
      ],
      cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' },
      partes: [...flash.map(({ id }) => id), ...dentroDe('flash')],
      relaciones: [],
    },
    ...flash.map((una) =>
      seccionViva(una, 'flash', una.seccion.lma, dentroDe(una.id), [
        ...seCopiaEn(estado, una.seccion),
        ...laLeeElProcesador(estado, una.seccion),
      ]),
    ),
    {
      id: 'sram',
      padre: null,
      nombre: 'SRAM',
      categoria: 'implementacion',
      valor: sram.length === 0 ? 'vacía' : `ocupados ${bytes(llenas(sram))} de ${SRAM.cuantos}`,
      explicacion: 'Las variables y la pila. Al encender el chip trae ruido.',
      cifras: [
        { nombre: 'Empieza en', valor: enHexadecimal(SRAM.desde), categoria: 'implementacion' },
        { nombre: 'Mide', valor: '8 KiB', categoria: 'implementacion' },
      ],
      cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' },
      partes: [...sram.map(({ id }) => id), ...dentroDe('sram')],
      relaciones: [],
    },
    ...sram.map((una) => seccionViva(una, 'sram', una.seccion.vma, dentroDe(una.id), [])),
    ...vivas,
    ...(fuera.length === 0 ? [] : [otroSitio]),
    ...fuera.map((una) =>
      seccionViva(
        una,
        'fuera',
        enFlash(una.seccion.vma) ? una.seccion.lma : una.seccion.vma,
        dentroDe(una.id),
        [],
      ),
    ),
    ...trozos.map(trozoVivo),
  ];
}

function procesador(estado: Estado): PiezaViva {
  const { fase, registros } = estado;
  return {
    id: 'procesador',
    padre: null,
    nombre: 'Procesador',
    valor:
      fase.tipo === 'perdido'
        ? 'parado en un fallo'
        : fase.tipo === 'en-marcha'
          ? 'dando vueltas en `main`'
          : registros !== null
            ? 'ejecuta `arrancar`'
            : estaEncendido(estado)
              ? 'recién encendido'
              : 'apagado',
    explicacion:
      'Al salir del reinicio lee dos palabras de la flash. No sabe nada del guion ni de las secciones.',
    cifras:
      registros === null
        ? []
        : [
            medida('Puntero de pila', enHexadecimal(registros.pila)),
            medida('Salta a', enHexadecimal(registros.entra)),
          ],
    cita: { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.1.3, p. 2-4' },
    partes: [],
    relaciones: [],
  };
}

/** Un estado no cambia nunca, así que sus piezas se calculan una sola vez. */
const anatomias = new WeakMap<Estado, ReadonlyMap<IdPieza, PiezaViva>>();

function anatomiaDe(estado: Estado): ReadonlyMap<IdPieza, PiezaViva> {
  const hecha = anatomias.get(estado);
  if (hecha !== undefined) return hecha;
  const piezas = [
    ...objetosVivos(estado, trozosDe(estado)),
    ...guionYNombres(estado),
    ...memorias(estado),
    procesador(estado),
  ];
  const nueva = new Map(piezas.map((pieza) => [pieza.id, pieza]));
  anatomias.set(estado, nueva);
  return nueva;
}

export const primerNivel = (estado: Estado): readonly IdPieza[] =>
  [...anatomiaDe(estado).values()].flatMap(({ id, padre }) => (padre === null ? [id] : []));

export const examinar = (estado: Estado, id: IdPieza): PiezaViva | null => anatomiaDe(estado).get(id) ?? null;

/** Las piezas que se ven distintas después de un paso. */
export function cambiadas(antes: Estado, despues: Estado): readonly IdPieza[] {
  if (antes === despues) return [];
  const viejas = anatomiaDe(antes);
  const nuevas = anatomiaDe(despues);
  return [...new Set([...nuevas.keys(), ...viejas.keys()])].filter((id) =>
    haCambiado(viejas.get(id) ?? null, nuevas.get(id) ?? null),
  );
}
