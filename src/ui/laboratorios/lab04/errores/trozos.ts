/**
 * Lo que hay en la memoria de cada protección, contado igual para las cinco: trozos con sus filas de ocho bytes y, por
 * cada variable, lo que guarda. Aquí no se decide dónde va nada.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { cantidad, enumerar, numero } from '#dominio/laboratorios/lab04/comun/textos.ts';
import { BYTES_DE_UNA_CAPACIDAD } from '#dominio/laboratorios/lab04/errores/capacidades.ts';
import type { EstadoDeCapacidades } from '#dominio/laboratorios/lab04/errores/capacidades.ts';
import { TERRENO, recorrerLista } from '#dominio/laboratorios/lab04/errores/confiado.ts';
import type { Confiado } from '#dominio/laboratorios/lab04/errores/confiado.ts';
import { BYTES_DE_UN_HANDLE, CASILLA } from '#dominio/laboratorios/lab04/errores/generaciones.ts';
import type { EstadoDeGeneraciones } from '#dominio/laboratorios/lab04/errores/generaciones.ts';
import { mirar } from '#dominio/laboratorios/lab04/errores/iniciada.ts';
import type { EstadoDeIniciada } from '#dominio/laboratorios/lab04/errores/iniciada.ts';
import type { Linea, Puesto } from '#dominio/laboratorios/lab04/errores/motor.ts';
import type { Entregado, EstadoDeNada } from '#dominio/laboratorios/lab04/errores/nada.ts';
import { enHexadecimal } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import type { Clase } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import { bytesDeClase } from '#dominio/laboratorios/lab04/errores/por-clases.ts';
import { BYTES_DE_UN_PUNTERO, alcance } from '#dominio/laboratorios/lab04/errores/programa.ts';
import type { Memoria } from '#dominio/laboratorios/lab04/errores/protecciones.ts';
import { GRANULO, direccionDe, sombraDe, zonaRojaDe } from '#dominio/laboratorios/lab04/errores/sombra.ts';
import type { EstadoDeSombra } from '#dominio/laboratorios/lab04/errores/sombra.ts';

export type Toque = 'lee' | 'escribe' | 'no';

export interface Byte {
  /** Sus dos cifras; `··` si nadie ha escrito ahí, y nada si no es de ningún bloque. */
  readonly cifras: string;
  readonly letra: string | null;
  /** `fuera`, lo que está al lado de un bloque y no es suyo; `vacio`, lo que nadie ha escrito. */
  readonly como: 'lleno' | 'vacio' | 'fuera';
  /** La última línea lo ha leído, lo ha escrito o no ha podido tocarlo. */
  readonly tocado: Toque | null;
}

export interface Fila {
  readonly id: IdPieza;
  readonly bytes: readonly Byte[];
  /** El byte de sombra que la resume. */
  readonly sombra: { readonly id: IdPieza; readonly cifras: string } | null;
}

export interface Trozo {
  readonly id: IdPieza;
  /** Su dirección o su número de hueco, como lo escribe quien lo guarda. */
  readonly lugar: string;
  readonly dueno: string;
  readonly situacion: 'vivo' | 'cuarentena' | 'libre' | 'retirado';
  readonly cabecera: { readonly id: IdPieza; readonly mide: string; readonly pisada: boolean } | null;
  readonly filas: readonly Fila[];
}

/** Lo que guarda una variable. */
export interface Guardado {
  readonly valor: string;
  /** Lo que mide el sitio al que deja llegar y si conserva la etiqueta, en una capacidad. */
  readonly limite: { readonly bytes: number; readonly etiqueta: boolean } | null;
}

export interface Renglon {
  readonly id: IdPieza;
  /** De qué grupo es: de la propia memoria, de las listas de libres o de ninguno. */
  readonly grupo: 'memoria' | 'listas' | null;
  readonly rotulo: string;
  readonly valor: string;
}

export interface Contenido {
  readonly trozos: readonly Trozo[];
  readonly guardado: Readonly<Record<string, Guardado>>;
  /** Debajo de la memoria: lo que queda sin cortar, la lista de libres de cada tamaño, la cuarentena. */
  readonly debajo: readonly Renglon[];
}

/** Una dirección de verdad no cabe: se dejan el principio y el final, que es en lo que se diferencian. */
export function corta(direccion: number): string {
  const cifras = direccion.toString(16);
  return cifras.length <= 6 ? `0x${cifras}` : `0x${cifras.slice(0, 3)}…${cifras.slice(-3)}`;
}

/* — Lo que toca una línea —————————————————————————————————————————————————— */

interface Acceso {
  readonly variable: string;
  readonly desde: number;
  readonly bytes: number;
  readonly toque: Toque;
}

/** Un puntero guardado no mide lo mismo en todas: una capacidad ocupa el doble, y un handle, la mitad. */
const PUNTERO_EN: Readonly<Record<Clase, number>> = {
  nada: BYTES_DE_UN_PUNTERO,
  sombra: BYTES_DE_UN_PUNTERO,
  valores: BYTES_DE_UN_PUNTERO,
  generaciones: BYTES_DE_UN_HANDLE,
  capacidades: BYTES_DE_UNA_CAPACIDAD,
};

function accesoDe(linea: Linea, clase: Clase): Acceso | null {
  switch (linea.tipo) {
    case 'escribir':
    case 'texto':
      return { ...alcance(linea), toque: 'escribe' };
    case 'leer':
      return { ...alcance(linea), toque: 'lee' };
    case 'enlazar':
      return {
        variable: linea.en,
        desde: clase === 'generaciones' ? linea.desde / 2 : linea.desde,
        bytes: PUNTERO_EN[clase],
        toque: 'escribe',
      };
    case 'tomar':
    case 'soltar':
      return { variable: linea.variable, desde: 0, bytes: 4, toque: 'escribe' };
    case 'pedir':
    case 'liberar':
    case 'copiar':
    case 'olvidar':
    case 'terminar':
      return null;
  }
}

/** La dirección que guarda una variable, o `null` si no guarda ninguna. */
function direccionEn(memoria: Memoria, variable: string): number | null {
  switch (memoria.clase) {
    case 'nada':
    case 'sombra':
    case 'valores': {
      const direccion = memoria.estado.variables[variable] ?? 0;
      return direccion === 0 ? null : direccion;
    }
    case 'generaciones': {
      const handle = memoria.estado.variables[variable] ?? null;
      return handle === null ? null : handle.hueco * CASILLA;
    }
    case 'capacidades':
      return memoria.estado.variables[variable]?.direccion ?? null;
  }
}

type Tocar = (direccion: number) => Toque | null;

/** De la línea que ha ejecutado una protección: la última o, si se ha parado, en la que se paró. */
function toquesDe(
  { memoria, parado, respuestas }: Puesto,
  programa: readonly Linea[],
  hechas: number,
): Tocar {
  const ultima = respuestas.at(-1);
  const linea = parado ? programa.find((una) => una.numero === ultima?.linea) : programa[hechas - 1];
  const acceso = linea === undefined ? null : accesoDe(linea, memoria.clase);
  const base = acceso === null ? null : direccionEn(memoria, acceso.variable);
  if (acceso === null || base === null) return () => null;
  const toque = ultima?.linea === linea?.numero ? 'no' : acceso.toque;
  const desde = base + acceso.desde;
  return (direccion) => (direccion >= desde && direccion < desde + acceso.bytes ? toque : null);
}

/* — Los trozos ————————————————————————————————————————————————————————————— */

function letraDe(byte: number): string | null {
  if (byte === 32) return '␣';
  return byte > 32 && byte < 127 ? String.fromCharCode(byte) : null;
}

const lleno = (byte: number, tocado: Toque | null): Byte => ({
  cifras: enHexadecimal(byte),
  letra: letraDe(byte),
  como: 'lleno',
  tocado,
});

const sinCifras = (como: 'vacio' | 'fuera', tocado: Toque | null): Byte => ({
  cifras: como === 'vacio' ? '··' : '',
  letra: null,
  como,
  tocado,
});

const OCHO = Array.from({ length: GRANULO }, (_, lugar) => lugar);

const quienVive = (reparto: readonly Entregado[], direccion: number): readonly string[] =>
  reparto.filter((uno) => uno.vivo && uno.direccion === direccion).map(({ bloque }) => bloque);

const deQuien = (duenos: readonly string[]): string =>
  duenos.length === 0 ? 'libre' : `de ${enumerar(duenos)}`;

/** Una cabecera pisada puede decir cualquier cosa. Si es un disparate, se escribe como está en la memoria. */
const loQueMide = (cabecera: number): string => (cabecera < 1000 ? numero(cabecera) : corta(cabecera));

function trozosDelTerreno(
  clase: 'nada' | 'capacidades',
  { cabecera: ancho, memoria, cortes }: Confiado,
  reparto: readonly Entregado[],
  tocar: Tocar,
): readonly Trozo[] {
  return cortes.map(({ direccion, mide }): Trozo => {
    const id = `${clase}/trozo/${String(direccion)}`;
    const duenos = quienVive(reparto, direccion);
    const cabecera = memoria
      .slice(direccion - ancho, direccion)
      .reduceRight((valor, byte) => valor * 256 + byte, 0);
    return {
      id,
      lugar: String(direccion),
      dueno: deQuien(duenos),
      situacion: duenos.length === 0 ? 'libre' : 'vivo',
      cabecera: { id: `${id}/cabecera`, mide: loQueMide(cabecera), pisada: cabecera !== mide },
      filas: Array.from({ length: mide / GRANULO }, (_, lugar) => ({
        id: `${id}/${String(lugar * GRANULO)}`,
        sombra: null,
        bytes: OCHO.map((byte) => {
          const suya = direccion + lugar * GRANULO + byte;
          return lleno(memoria[suya] ?? 0, tocar(suya));
        }),
      })),
    };
  });
}

const sinRepartir = (clase: 'nada' | 'capacidades', { cima }: Confiado): Renglon => ({
  id: `${clase}/sin-cortar`,
  grupo: 'memoria',
  rotulo: 'sin repartir',
  valor: cantidad(TERRENO - cima, 'byte', 'bytes'),
});

const COMO_ACABA = { bien: '', 'en-bucle': ' y otra vez', fuera: ' y fuera' } as const;

const enDirecciones = (
  variables: Readonly<Record<string, number>>,
  escribir: (direccion: number) => string,
): Contenido['guardado'] =>
  Object.fromEntries(
    Object.entries(variables).map(([nombre, direccion]) => [
      nombre,
      { valor: direccion === 0 ? 'NULL' : escribir(direccion), limite: null },
    ]),
  );

const deNada = ({ asignador, variables, reparto }: EstadoDeNada, tocar: Tocar): Contenido => ({
  trozos: trozosDelTerreno('nada', asignador, reparto, tocar),
  guardado: enDirecciones(variables, String),
  debajo: [
    sinRepartir('nada', asignador),
    ...Object.keys(asignador.cabezas).map((mide): Renglon => {
      const { libres, acaba } = recorrerLista(asignador, Number(mide));
      const cadena = `${libres.join(' → ')}${COMO_ACABA[acaba]}`.trim();
      return {
        grupo: 'listas',
        id: `nada/listas/${mide}`,
        rotulo: `libres de ${mide}`,
        valor: cadena === '' ? 'ninguno' : cadena,
      };
    }),
  ],
});

const losDeLaCuarentena = (bloques: readonly string[]): string =>
  bloques.length === 0 ? 'ninguno' : enumerar(bloques);

const COMO_ESTA = { vivo: 'vivo', cuarentena: 'en cuarentena', libre: 'libre' } as const;

const deSombra = (estado: EstadoDeSombra, tocar: Tocar): Contenido => ({
  trozos: estado.bloques.map((suyo): Trozo => {
    const { bloque, lugar, bytes, situacion, memoria } = suyo;
    const id = `sombra/trozo/${String(lugar.clase)}-${String(lugar.numero)}`;
    const zona = zonaRojaDe(bytes);
    const principio = direccionDe(suyo) - zona;
    return {
      id,
      lugar: corta(principio + zona),
      dueno: `${bloque}, ${COMO_ESTA[situacion]}`,
      situacion,
      cabecera: null,
      filas: Array.from({ length: bytesDeClase(lugar.clase) / GRANULO }, (_, fila) => {
        const desde = fila * GRANULO;
        const suya = `${id}/${String(desde)}`;
        return {
          id: suya,
          bytes: OCHO.map((byte) => {
            const tocado = tocar(principio + desde + byte);
            const valor = memoria[desde + byte - zona];
            return valor === undefined ? sinCifras('fuera', tocado) : lleno(valor, tocado);
          }),
          sombra: { id: `${suya}/sombra`, cifras: enHexadecimal(sombraDe(estado, principio + desde)) },
        };
      }),
    };
  }),
  guardado: enDirecciones(estado.variables, corta),
  debajo: estado.cuarentena
    ? [
        {
          id: 'sombra/cuarentena',
          grupo: null,
          rotulo: 'en cuarentena',
          valor: losDeLaCuarentena(
            estado.bloques.filter(({ situacion }) => situacion === 'cuarentena').map(({ bloque }) => bloque),
          ),
        },
      ]
    : [],
});

function deValores(estado: EstadoDeIniciada, tocar: Tocar): Contenido {
  const { reparto, variables } = estado;
  const sitios = [...new Map(reparto.map((uno) => [uno.direccion, uno])).values()];
  return {
    trozos: sitios.map(({ direccion, bytes }): Trozo => {
      const id = `valores/trozo/${direccion.toString(16)}`;
      const duenos = quienVive(reparto, direccion);
      const { memoria, vacios } = mirar(estado, direccion, bytes);
      return {
        id,
        lugar: corta(direccion),
        dueno: deQuien(duenos),
        situacion: duenos.length === 0 ? 'libre' : 'vivo',
        cabecera: null,
        filas: Array.from({ length: Math.ceil(bytes / GRANULO) }, (_, fila) => ({
          id: `${id}/${String(fila * GRANULO)}`,
          sombra: null,
          bytes: OCHO.map((byte) => {
            const lugar = fila * GRANULO + byte;
            const valor = memoria[lugar];
            const tocado = tocar(direccion + lugar);
            if (valor === undefined) return sinCifras('fuera', tocado);
            return vacios[lugar] === true ? sinCifras('vacio', tocado) : lleno(valor, tocado);
          }),
        })),
      };
    }),
    guardado: enDirecciones(variables, corta),
    debajo: [],
  };
}

const deGeneraciones = ({ huecos, memoria, variables }: EstadoDeGeneraciones, tocar: Tocar): Contenido => ({
  trozos: huecos.map(({ generacion, bloque, retirado }, hueco): Trozo => {
    const id = `generaciones/hueco/${String(hueco)}`;
    return {
      id,
      lugar: `${String(hueco)}, gen. ${numero(generacion)}`,
      dueno: retirado ? 'retirado' : bloque === null ? 'libre' : `de ${bloque}`,
      situacion: retirado ? 'retirado' : bloque === null ? 'libre' : 'vivo',
      cabecera: null,
      filas: Array.from({ length: CASILLA / GRANULO }, (_, fila) => ({
        id: `${id}/${String(fila * GRANULO)}`,
        sombra: null,
        bytes: OCHO.map((byte) => {
          const suya = hueco * CASILLA + fila * GRANULO + byte;
          return lleno(memoria[suya] ?? 0, tocar(suya));
        }),
      })),
    };
  }),
  guardado: Object.fromEntries(
    Object.entries(variables).map(([nombre, handle]) => [
      nombre,
      {
        valor: handle === null ? 'ninguno' : `${String(handle.hueco)}, gen. ${numero(handle.generacion)}`,
        limite: null,
      },
    ]),
  ),
  debajo: [],
});

const deCapacidades = (
  { asignador, variables, reparto, cuarentena, barrerCon }: EstadoDeCapacidades,
  tocar: Tocar,
): Contenido => ({
  trozos: trozosDelTerreno('capacidades', asignador, reparto, tocar),
  guardado: Object.fromEntries(
    Object.entries(variables).map(([nombre, suya]) => [
      nombre,
      suya === null
        ? { valor: 'NULL', limite: null }
        : {
            valor: `${String(suya.direccion)} a ${String(suya.direccion + suya.bytes - 1)}`,
            limite: { bytes: suya.bytes, etiqueta: suya.valida },
          },
    ]),
  ),
  debajo: [
    sinRepartir('capacidades', asignador),
    ...(barrerCon === null
      ? []
      : [
          {
            id: 'capacidades/cuarentena',
            grupo: null,
            rotulo: 'en cuarentena',
            valor: losDeLaCuarentena(cuarentena),
          },
        ]),
  ],
});

export function contenidoDe(puesto: Puesto, programa: readonly Linea[], hechas: number): Contenido {
  const tocar = toquesDe(puesto, programa, hechas);
  const { memoria } = puesto;
  switch (memoria.clase) {
    case 'nada':
      return deNada(memoria.estado, tocar);
    case 'sombra':
      return deSombra(memoria.estado, tocar);
    case 'valores':
      return deValores(memoria.estado, tocar);
    case 'generaciones':
      return deGeneraciones(memoria.estado, tocar);
    case 'capacidades':
      return deCapacidades(memoria.estado, tocar);
  }
}
