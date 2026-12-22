/** El motor de `ins-arbol-de-tablas`: pone y quita páginas, y crea y libera las tablas que hacen falta. */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PISOS, RAIZ, esCantidad, esPagina, existe, mismaTabla, tablaDe, tablasPara } from './arbol.ts';
import type { Piso, Tabla } from './arbol.ts';
import type { Accion, Configuracion, Estado, Motivo, Orden, Suceso, Tarea } from './estado.ts';
import { narrar } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';
import { describir } from './textos.ts';

export type { Accion, Configuracion, Estado, Orden, Suceso } from './estado.ts';

type Paso = Transicion<Estado, Suceso>;

/** Con más, el dibujo no se podría leer. */
const TOPE = 128;

const noProcede = (estado: Estado, motivo: Motivo): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', ...motivo }],
});

const conPaginas = (estado: Estado, nuevas: readonly number[]): Estado => {
  const paginas = [...estado.paginas, ...nuevas].toSorted((una, otra) => una - otra);
  return { ...estado, paginas, tablas: tablasPara(paginas), tarea: null };
};

const cuenta = ({ tablas, paginas }: Estado): { readonly tablas: number; readonly paginas: number } => ({
  tablas: tablas.length,
  paginas: paginas.length,
});

/** Por qué no se pueden poner unas páginas, o `null` si se puede. */
function pega(estado: Estado, paginas: readonly number[]): Motivo | null {
  if (!paginas.every(esPagina)) return { motivo: 'direccion' };
  const puesta = paginas.find((pagina) => estado.paginas.includes(pagina));
  if (puesta !== undefined) return { motivo: 'ya-esta', pagina: puesta };
  return estado.paginas.length + paginas.length > TOPE ? { motivo: 'demasiadas' } : null;
}

function empezarAPoner(estado: Estado, pagina: number): Paso {
  const motivo = pega(estado, [pagina]);
  if (motivo !== null) return noProcede(estado, motivo);
  return {
    estado: { ...estado, tarea: { pagina, piso: RAIZ, nuevas: 0 } },
    sucesos: [{ tipo: 'empieza', pagina }],
  };
}

/** El piso de debajo, o `null` en el último. */
const debajoDe = (piso: Piso): Piso | null => PISOS.find((otro) => otro === piso - 1) ?? null;

function seguirPoniendo(estado: Estado, { pagina, piso, nuevas }: Tarea): Paso {
  const debajo = debajoDe(piso);
  if (debajo === null) {
    const final = conPaginas(estado, [pagina]);
    return { estado: final, sucesos: [{ tipo: 'puesta', pagina, nuevas, ...cuenta(final) }] };
  }
  const tabla = tablaDe(pagina, debajo);
  if (existe(estado.tablas, tabla)) {
    return {
      estado: { ...estado, tarea: { pagina, piso: debajo, nuevas } },
      sucesos: [{ tipo: 'baja', pagina, tabla }],
    };
  }
  return {
    estado: {
      ...estado,
      tablas: [...estado.tablas, tabla],
      tarea: { pagina, piso: debajo, nuevas: nuevas + 1 },
    },
    sucesos: [{ tipo: 'crea', pagina, tabla }],
  };
}

function ponerVarias(estado: Estado, orden: Extract<Orden, { tipo: 'poner-varias' }>): Paso {
  const { desde, cuantas, salto } = orden;
  if (!esCantidad(cuantas)) return noProcede(estado, { motivo: 'cuantas' });
  if (!esCantidad(salto)) return noProcede(estado, { motivo: 'separacion' });
  if (cuantas > TOPE) return noProcede(estado, { motivo: 'demasiadas' });
  const paginas = Array.from({ length: cuantas }, (_, i) => desde + i * salto);
  const motivo = pega(estado, paginas);
  if (motivo !== null) return noProcede(estado, motivo);
  const final = conPaginas(estado, paginas);
  const nuevas = final.tablas.length - estado.tablas.length;
  return {
    estado: final,
    sucesos: [{ tipo: 'puestas', desde, cuantas, salto, nuevas, ...cuenta(final) }],
  };
}

function quitar(estado: Estado, pagina: number): Paso {
  if (!esPagina(pagina)) return noProcede(estado, { motivo: 'direccion' });
  if (!estado.paginas.includes(pagina)) return noProcede(estado, { motivo: 'no-esta', pagina });
  const paginas = estado.paginas.filter((otra) => otra !== pagina);
  const final = { ...estado, paginas, tablas: tablasPara(paginas) };
  const liberadas = estado.tablas.length - final.tablas.length;
  return { estado: final, sucesos: [{ tipo: 'quitada', pagina, liberadas, ...cuenta(final) }] };
}

function obedecer(estado: Estado, orden: Orden): Paso {
  switch (orden.tipo) {
    case 'poner':
      return empezarAPoner(estado, orden.pagina);
    case 'poner-varias':
      return ponerVarias(estado, orden);
    case 'quitar':
      return quitar(estado, orden.pagina);
  }
}

function reducir(estado: Estado, accion: Accion): Paso {
  if (accion.tipo === 'seguir') {
    return estado.tarea === null
      ? noProcede(estado, { motivo: 'nada-pendiente' })
      : seguirPoniendo(estado, estado.tarea);
  }
  if (estado.tarea !== null) return noProcede(estado, { motivo: 'ocupado' });
  if (accion.tipo !== 'guion') return obedecer(estado, accion);
  const [orden, ...guion] = estado.guion;
  if (orden === undefined) return noProcede(estado, { motivo: 'nada-pendiente' });
  return obedecer({ ...estado, guion }, orden);
}

/** Las que justifican que una tabla exista: las puestas y la que se está poniendo. */
const conLaPendiente = ({ paginas, tarea }: Estado): readonly number[] =>
  tarea === null ? paginas : [...paginas, tarea.pagina];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-arbol-de-tablas',
  iniciar: ({ guion }) => ({ paginas: [], tablas: tablasPara([]), tarea: null, guion }),
  reducir,
  siguiente: ({ tarea, guion }) => {
    if (tarea !== null) return { tipo: 'seguir' };
    return guion.length > 0 ? { tipo: 'guion' } : null;
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'a cada página se llega por cuatro tablas',
      seCumple: ({ paginas, tablas }) =>
        paginas.every((pagina) => PISOS.every((piso) => existe(tablas, tablaDe(pagina, piso)))),
    },
    {
      nombre: 'ninguna tabla está vacía, salvo la primera',
      seCumple: (estado) => {
        const paginas = conLaPendiente(estado);
        return estado.tablas.every(
          (tabla) =>
            tabla.piso === RAIZ || paginas.some((pagina) => mismaTabla(tabla, tablaDe(pagina, tabla.piso))),
        );
      },
    },
    {
      nombre: 'hay como mucho tres tablas por página, más la primera',
      seCumple: (estado) => estado.tablas.length <= 1 + 3 * conLaPendiente(estado).length,
    },
  ],
};

export type { Tabla };
