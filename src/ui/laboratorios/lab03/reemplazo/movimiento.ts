/** Lo que se mueve de un paso a otro y lo que puede mandar el lector. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { idDeCopia, idDeMarco, idDePeticion } from '#dominio/laboratorios/lab03/reemplazo/textos.ts';
import { VENTANA_MAXIMA } from '#dominio/laboratorios/lab03/reemplazo/tipos.ts';
import type {
  AccionDeReemplazo,
  EstadoDeReemplazo,
  PaginaNombrada,
  SucesoDeReemplazo,
} from '#dominio/laboratorios/lab03/reemplazo/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

type Estado = EstadoDeReemplazo;

interface Porte {
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  readonly que: string;
}

const escrita = ({ conProceso, proceso, pagina }: PaginaNombrada): string =>
  conProceso ? `${proceso}${pagina}` : String(pagina);

function portesDe(suceso: SucesoDeReemplazo): readonly Porte[] {
  switch (suceso.tipo) {
    case 'acierto':
      return suceso.orden === null
        ? []
        : [
            {
              desde: idDeMarco(suceso.marco),
              hacia: idDePeticion(suceso.pagina.proceso, suceso.orden),
              que: 'está',
            },
          ];
    case 'fallo':
      return suceso.orden === null
        ? []
        : [
            {
              desde: idDePeticion(suceso.pagina.proceso, suceso.orden),
              hacia: 'memoria',
              que: `¿${escrita(suceso.pagina)}?`,
            },
          ];
    case 'escrita-en-disco':
      return [
        { desde: idDeMarco(suceso.marco), hacia: idDeCopia(suceso.pagina), que: escrita(suceso.pagina) },
      ];
    case 'cargada':
      // Una página de ceros no viene de ningún sitio.
      return suceso.desde === 'ceros'
        ? []
        : [{ desde: idDeCopia(suceso.pagina), hacia: idDeMarco(suceso.marco), que: escrita(suceso.pagina) }];
    case 'segunda-oportunidad':
    case 'pasa-de-largo':
    case 'victima':
    case 'descartada':
    case 'liberada':
    case 'suspendido':
    case 'reanudado':
    case 'ventana':
    case 'no-procede':
      return [];
  }
}

/** Lo que queda del paso para que se vea llegar lo último. */
const ACABA = 0.95;

export function viajes({ sucesos }: { readonly sucesos: readonly SucesoDeReemplazo[] }): readonly Viaje[] {
  const portes = sucesos.flatMap(portesDe);
  const cada = ACABA / portes.length;
  return portes.map((porte, lugar) => ({ ...porte, tramo: [lugar * cada, (lugar + 1) * cada] }));
}

const cuantasPide = ({ configuracion }: Estado, nombre: string): number =>
  configuracion.programas.find(({ proceso }) => proceso === nombre)?.peticiones.length ?? 0;

/** Suspender un proceso que aún tenga algo que pedir, cambiar la ventana y, en la escena libre, escribir en una página. */
export function accionesDelLector(estado: Estado): readonly AccionDeReemplazo[] {
  const { procesos, configuracion, ventana, enCurso } = estado;
  const deProceso =
    procesos.length < 2
      ? []
      : procesos
          .filter(({ nombre, hechas, suspendido }) => suspendido || hechas < cuantasPide(estado, nombre))
          .map(({ nombre, suspendido }): AccionDeReemplazo => ({
            tipo: suspendido ? 'reanudar' : 'suspender',
            proceso: nombre,
          }));
  const deVentana =
    configuracion.politica !== 'conjunto-de-trabajo'
      ? []
      : [ventana - 1, ventana + 1]
          .filter((una) => una >= 1 && una <= VENTANA_MAXIMA)
          .map((una): AccionDeReemplazo => ({ tipo: 'cambiar-ventana', ventana: una }));
  const escrituras =
    !configuracion.sePide || enCurso !== null
      ? []
      : configuracion.programas.flatMap(({ proceso, peticiones: [primera] }): readonly AccionDeReemplazo[] =>
          primera === undefined || procesos.some(({ nombre, suspendido }) => nombre === proceso && suspendido)
            ? []
            : [{ tipo: 'pedir', proceso, pagina: primera.pagina, escritura: true }],
        );
  return [...escrituras, ...deProceso, ...deVentana];
}
