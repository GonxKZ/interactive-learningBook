/** Las lecturas de un recorrido anidado, de una en una, con lo que el procesador recuerda del anterior. */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  caminoDeFila,
  clave,
  columnasDe,
  cuantas,
  esLaDelDato,
  fisicaDe,
  loQueToca,
  marcoDe,
  paginasDe,
  quedanPaginas,
  sinGuardarNada,
} from './estado.ts';
import type { Celda, Configuracion, Estado } from './estado.ts';
import { deQueEsLaFila, narrar } from './narracion.ts';
import type { Suceso } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';

export type { Configuracion, Estado } from './estado.ts';
export type { Suceso } from './narracion.ts';

export type Accion =
  /** La lectura que toca. */
  | { readonly tipo: 'leer' }
  /** La que toca y las que quedan en su fila. */
  | { readonly tipo: 'acabar-la-fila' }
  /** Pasa a la página siguiente cuando esta ya está traducida. */
  | { readonly tipo: 'otra-pagina' }
  /** Borra lo que el procesador recuerda, como al cambiar de invitado. */
  | { readonly tipo: 'olvidar' };

type Paso = Transicion<Estado, Suceso>;

const ahorrarFila = (celdas: Estado['celdas'], fila: number, hasta: number): Estado['celdas'] =>
  celdas.map((columnas, otra) =>
    otra === fila ? columnas.map((celda, columna) => (columna < hasta ? 'ahorrada' : celda)) : columnas,
  );

/** Si se acaba de entrar en una fila cuyo marco ya se sabe, se salta las tablas del hipervisor. */
function saltarLoSabido(estado: Estado, esNuevo: boolean): Paso {
  const toca = loQueToca(estado);
  if (toca?.columna !== 0 || estado.anfitrion === 0) return { estado, sucesos: [] };
  const fisica = fisicaDe(estado, caminoDeFila(estado, toca.fila));
  if (!estado.fisicas.includes(fisica)) return { estado, sucesos: [] };
  return {
    estado: { ...estado, celdas: ahorrarFila(estado.celdas, toca.fila, estado.anfitrion) },
    sucesos: [
      {
        tipo: 'ya-se-sabe',
        fila: toca.fila,
        fisica,
        marco: marcoDe(fisica),
        cuantas: estado.anfitrion,
        esNuevo,
      },
    ],
  };
}

/** Si ya no queda nada que leer, se ha llegado al dato. */
function mirarSiHaLlegado(paso: Paso): Paso {
  const { estado, sucesos } = paso;
  if (loQueToca(estado) !== null) return paso;
  const marco = marcoDe(fisicaDe(estado, caminoDeFila(estado, estado.invitado)));
  return {
    estado,
    sucesos: [
      ...sucesos,
      { tipo: 'llega', marco, lecturas: estado.lecturas.at(-1) ?? 0, peor: sinGuardarNada(estado) },
    ],
  };
}

/** Pone una página en la cuadrícula. Las filas de las tablas a las que ya se sabe llegar no hacen falta. */
function empezar(antes: Estado, cual: number): Paso {
  const pagina = antes.paginas[cual] ?? [];
  const caminos = Array.from({ length: antes.invitado + 1 }, (_, fila) => clave(pagina.slice(0, fila)));
  const conocida = caminos.findLastIndex(
    (camino, fila) => fila > 0 && fila < antes.invitado && antes.tablas.includes(camino),
  );
  const desde = Math.max(conocida, 0);
  const enBlanco = { ...antes, cual, vistas: [...new Set([...antes.vistas, ...caminos])] };
  const estado: Estado = {
    ...enBlanco,
    lecturas: [...antes.lecturas, 0],
    celdas: caminos.map((_, fila) =>
      Array.from({ length: columnasDe(enBlanco, fila) }, (): Celda =>
        fila < desde ? 'ahorrada' : 'pendiente',
      ),
    ),
  };
  const sucesos: Suceso[] = cual === 0 ? [] : [{ tipo: 'empieza', cual }];
  if (desde > 0) sucesos.push({ tipo: 'conoce-la-tabla', fila: desde, cuantas: cuantas(estado, 'ahorrada') });
  const saltado = saltarLoSabido(estado, false);
  return mirarSiHaLlegado({ estado: saltado.estado, sucesos: [...sucesos, ...saltado.sucesos] });
}

function iniciar(configuracion: Configuracion): Estado {
  const { invitado, anfitrion, guarda } = configuracion;
  return empezar(
    {
      invitado,
      anfitrion,
      guarda,
      paginas: paginasDe(configuracion),
      cual: 0,
      celdas: [],
      lecturas: [],
      vistas: [],
      fisicas: [],
      tablas: [],
    },
    0,
  ).estado;
}

function leer(estado: Estado): Paso {
  const toca = loQueToca(estado);
  if (toca === null)
    return { estado, sucesos: [{ tipo: quedanPaginas(estado) ? 'traducida' : 'terminado' }] };
  const { fila, columna } = toca;
  const camino = caminoDeFila(estado, fila);
  const fisica = fisicaDe(estado, camino);
  const leida: Estado = {
    ...estado,
    lecturas: estado.lecturas.with(-1, (estado.lecturas.at(-1) ?? 0) + 1),
    celdas: estado.celdas.map((columnas, otra) =>
      otra === fila ? columnas.with(columna, 'leida') : columnas,
    ),
  };
  if (columna < estado.anfitrion) {
    const ultima = columna === estado.anfitrion - 1;
    const marco = marcoDe(fisica);
    const seApunta = ultima && estado.guarda.fisicas;
    return mirarSiHaLlegado({
      estado: seApunta ? { ...leida, fisicas: [...estado.fisicas, fisica] } : leida,
      sucesos: [
        { tipo: 'lee-del-hipervisor', fila, nivel: columna, fisica, marco: ultima ? marco : null },
        ...(seApunta ? [{ tipo: 'apunta-la-fisica', fisica, marco } as const] : []),
      ],
    });
  }
  const siguiente = caminoDeFila(estado, fila + 1);
  const da = fisicaDe(estado, siguiente);
  const esTabla = !esLaDelDato(estado, fila + 1);
  const seApunta = esTabla && estado.guarda.tablas;
  const saltado = saltarLoSabido(
    seApunta ? { ...leida, tablas: [...estado.tablas, clave(siguiente)] } : leida,
    true,
  );
  return mirarSiHaLlegado({
    estado: saltado.estado,
    sucesos: [
      { tipo: 'lee-del-invitado', fila, linea: siguiente.at(-1) ?? 0, da, esTabla },
      ...(seApunta ? [{ tipo: 'apunta-la-tabla', fila: fila + 1, fisica: da } as const] : []),
      ...saltado.sucesos,
    ],
  });
}

function acabarLaFila(estado: Estado): Paso {
  const fila = loQueToca(estado)?.fila;
  let paso = leer(estado);
  while (fila !== undefined && loQueToca(paso.estado)?.fila === fila) {
    const otro = leer(paso.estado);
    paso = { estado: otro.estado, sucesos: [...paso.sucesos, ...otro.sucesos] };
  }
  return paso;
}

function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'leer':
      return leer(estado);
    case 'acabar-la-fila':
      return acabarLaFila(estado);
    case 'otra-pagina':
      if (loQueToca(estado) !== null) return { estado, sucesos: [{ tipo: 'sin-acabar' }] };
      if (!quedanPaginas(estado)) return { estado, sucesos: [{ tipo: 'terminado' }] };
      return empezar(estado, estado.cual + 1);
    case 'olvidar': {
      const recuerda = estado.fisicas.length + estado.tablas.length;
      if (recuerda === 0) return { estado, sucesos: [{ tipo: 'nada-que-olvidar' }] };
      return {
        estado: { ...estado, fisicas: [], tablas: [] },
        sucesos: [{ tipo: 'olvida', cuantas: recuerda }],
      };
    }
  }
}

function siguiente(estado: Estado): Accion | null {
  if (loQueToca(estado) !== null) return { tipo: 'leer' };
  return quedanPaginas(estado) ? { tipo: 'otra-pagina' } : null;
}

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'olvidar') return 'El procesador olvida lo que tenía guardado';
  if (accion.tipo === 'otra-pagina') return `Traduce la página ${estado.cual + 2}`;
  const toca = loQueToca(estado);
  if (toca === null) return 'No queda nada que leer en esta página';
  const { fila, columna } = toca;
  if (accion.tipo === 'acabar-la-fila')
    return `Lee todo lo que falta para ${deQueEsLaFila(estado.invitado, fila)}`;
  return columna < estado.anfitrion
    ? `Lee la tabla ${columna + 1} del hipervisor, para ${deQueEsLaFila(estado.invitado, fila)}`
    : `Lee ${deQueEsLaFila(estado.invitado, fila)}`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-recorrido-bidimensional',
  iniciar,
  reducir,
  siguiente,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cada lectura se cuenta una vez',
      seCumple: (estado) => cuantas(estado, 'leida') === (estado.lecturas.at(-1) ?? 0),
    },
    {
      nombre: 'lo que se lee y lo que se ahorra suman (g + 1)(h + 1) − 1',
      seCumple: (estado) => estado.celdas.flat().length === sinGuardarNada(estado),
    },
    {
      nombre: 'no se lee nada sin haber leído lo que dice dónde está',
      seCumple: ({ celdas }) => {
        const todas = celdas.flat();
        const primera = todas.indexOf('pendiente');
        return primera < 0 || !todas.includes('leida', primera);
      },
    },
    {
      nombre: 'solo se recuerda lo que el procesador sabe guardar',
      seCumple: ({ guarda, fisicas, tablas }) =>
        (guarda.fisicas || fisicas.length === 0) && (guarda.tablas || tablas.length === 0),
    },
  ],
};
