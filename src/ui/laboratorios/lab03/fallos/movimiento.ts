/** Lo que se mueve de un paso a otro y lo que puede mandar el lector. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { estaVivo } from '#dominio/laboratorios/lab03/fallos/consultas.ts';
import { mesaDeFallos } from '#dominio/laboratorios/lab03/fallos/mesa.ts';
import {
  ID_DE_CEROS,
  idDeMarco,
  idDePagina,
  idDePaginaDeArchivo,
  idDeProceso,
} from '#dominio/laboratorios/lab03/fallos/textos.ts';
import type {
  AccionDeFallos,
  EstadoDeFallos,
  Orden,
  Proceso,
  SucesoDeFallos,
} from '#dominio/laboratorios/lab03/fallos/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { HIJOS_DEL_LECTOR } from './geometria.ts';

interface Porte {
  readonly desde: IdPieza | null;
  readonly hacia: IdPieza | null;
  readonly que: string;
}

const deQueMarco = (marco: number | null): IdPieza => (marco === null ? ID_DE_CEROS : idDeMarco(marco));

function portesDe(suceso: SucesoDeFallos): readonly Porte[] {
  switch (suceso.tipo) {
    case 'falla':
      return [{ desde: idDePagina(suceso.pagina), hacia: 'fallo', que: 'fallo' }];
    case 'marco-conseguido': {
      const { marco, desde, delArchivo, origen } = suceso;
      if (marco === null) return [];
      const hacia = idDeMarco(marco);
      if (origen === 'disco' && delArchivo !== null) {
        return [
          { desde: idDePaginaDeArchivo(delArchivo.nombre, delArchivo.pagina), hacia, que: 'del disco' },
        ];
      }
      if (origen === 'copia' && desde !== null) return [{ desde: idDeMarco(desde), hacia, que: 'copia' }];
      return origen === 'a-cero' ? [{ desde: ID_DE_CEROS, hacia, que: 'ceros' }] : [];
    }
    case 'enchufa':
      return [
        {
          desde: deQueMarco(suceso.marco),
          hacia: idDePagina(suceso.pagina),
          que: suceso.marco === null ? 'ceros' : String(suceso.marco),
        },
      ];
    case 'acceso-directo': {
      const [pagina, marco] = [idDePagina(suceso.pagina), deQueMarco(suceso.marco)];
      return suceso.clase === 'leer'
        ? [{ desde: marco, hacia: pagina, que: suceso.contenido }]
        : [{ desde: pagina, hacia: marco, que: suceso.contenido }];
    }
    case 'bifurca':
      return [{ desde: idDeProceso(suceso.proceso), hacia: idDeProceso(suceso.hijo), que: 'fork' }];
    case 'lee-de-fuera':
      return suceso.estaba
        ? []
        : [
            {
              desde: idDePaginaDeArchivo(suceso.archivo, suceso.pagina),
              hacia: idDeMarco(suceso.marco),
              que: 'del disco',
            },
          ];
    case 'recupera':
      return suceso.guardada
        ? [
            {
              desde: idDeMarco(suceso.marco),
              hacia: idDePaginaDeArchivo(suceso.archivo, suceso.pagina),
              que: 'al disco',
            },
          ]
        : [];
    case 'reserva':
    case 'sin-compromiso':
    case 'fork-sin-sitio':
    case 'region-encontrada':
    case 'senal':
    case 'olvida':
    case 'suelta':
    case 'termina':
    case 'sin-marcos':
    case 'no-procede':
      return [];
  }
}

/** Lo que queda del paso para que se vea llegar lo último. */
const ACABA = 0.95;

/** Uno detrás de otro. Si algo sale de una pieza que aún no estaba, o llega a una que ya no está, no se dibuja. */
export function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly SucesoDeFallos[];
  readonly anterior: EstadoDeFallos;
  readonly estado: EstadoDeFallos;
}): readonly Viaje[] {
  const portes = sucesos.flatMap(portesDe).flatMap(({ desde, hacia, que }) => {
    if (desde === null || hacia === null) return [];
    return hay(anterior, desde) && hay(estado, hacia) ? [{ desde, hacia, que }] : [];
  });
  const cada = ACABA / portes.length;
  return portes.map((porte, lugar) => ({ ...porte, tramo: [lugar * cada, (lugar + 1) * cada] }));
}

/** Si esa pieza está en ese estado. Los marcos y los archivos están siempre. */
function hay({ procesos, enCurso }: EstadoDeFallos, id: IdPieza): boolean {
  if (id === 'fallo') return enCurso !== null;
  if (!id.startsWith('proceso-')) return true;
  const [deProceso, region] = id.split('/');
  const proceso = procesos.find(({ nombre }) => idDeProceso(nombre) === deProceso);
  if (proceso === undefined) return false;
  return region === undefined || proceso.regiones.some(({ nombre }) => nombre === region);
}

/** La primera página en la que escribir sería un fallo, y la primera que tiene marco. */
function ordenesDe({ nombre, regiones, tabla }: Proceso): readonly Orden[] {
  const paginas = regiones.flatMap(({ inicio, paginas: cuantas, escribir }) =>
    Array.from({ length: cuantas }, (_, indice) => ({ pagina: inicio + indice, escribir })),
  );
  const sinPermiso = paginas.find(({ pagina, escribir }) => escribir && tabla[pagina]?.escribible !== true);
  const conMarco = paginas.find(({ pagina }) => tabla[pagina] !== undefined);
  return [
    ...(sinPermiso === undefined
      ? []
      : [
          {
            tipo: 'escribir',
            proceso: nombre,
            pagina: sinPermiso.pagina,
            contenido: `de ${nombre}`,
          } as const,
        ]),
    ...(conMarco === undefined
      ? []
      : [{ tipo: 'olvidar', proceso: nombre, pagina: conMarco.pagina, cuantas: 1 } as const]),
    { tipo: 'terminar', proceso: nombre },
  ];
}

/** Sin marcos o sin compromiso para otro proceso, `fork` contesta que no y todo se queda como estaba. */
const seNiega = (estado: EstadoDeFallos, accion: AccionDeFallos): boolean =>
  mesaDeFallos.motor
    .reducir(estado, accion)
    .sucesos.some(({ tipo }) => tipo === 'fork-sin-sitio' || tipo === 'sin-compromiso');

/** Lo que no se hace tocando una página: escribir, devolver, crear un hijo y terminar. */
export function accionesDelLector(estado: EstadoDeFallos): readonly AccionDeFallos[] {
  if (!estado.configuracion.mandaElLector || estado.enCurso !== null) return [];
  const vivos = estado.procesos.filter(estaVivo);
  // Los hijos son siempre del primero: su hoja es la que se les ha guardado.
  const padre = vivos.find(({ nombre }) => nombre === estado.configuracion.procesos[0]);
  // Los hijos que la escena va a crear sola no se ofrecen: llegarían dos con el mismo nombre.
  const hijo = HIJOS_DEL_LECTOR.find(
    (nombre) =>
      estado.procesos.every((proceso) => proceso.nombre !== nombre) &&
      estado.configuracion.guion.every((orden) => orden.tipo !== 'fork' || orden.hijo !== nombre),
  );
  const crear: readonly Orden[] =
    padre === undefined || hijo === undefined ? [] : [{ tipo: 'fork', proceso: padre.nombre, hijo }];
  return [...vivos.flatMap(ordenesDe), ...crear]
    .map((orden) => ({ tipo: 'mandar', orden }) as const)
    .filter((accion) => !seNiega(estado, accion));
}
