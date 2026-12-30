import type { CSSProperties } from 'react';
import { mesaDeFallos } from '#dominio/laboratorios/lab03/fallos/mesa.ts';
import { PAGINAS_A_LA_VISTA } from '#dominio/laboratorios/lab03/fallos/piezas.ts';
import {
  ID_DE_CEROS,
  idDeArchivo,
  idDeMarco,
  idDePaginaDeArchivo,
  idDeProceso,
  idDeRegion,
} from '#dominio/laboratorios/lab03/fallos/textos.ts';
import type { Fallo } from '#dominio/laboratorios/lab03/fallos/tipos.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  celdasDeRam,
  hojasDibujadas,
  laDeNadie,
  loQueCabe,
  loQueOcupa,
  marcosDibujados,
  paginasDibujadas,
  tresCuentas,
} from './geometria.ts';
import type { HojaDibujada, MarcoDibujado, PaginaDibujada, RegionDibujada } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeFallos>;
type SoloEstado = Pick<Props, 'estado' | 'pieza'>;
type Tocable = Pick<Props, 'estado' | 'pieza' | 'actuar'>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

const enCentesimas = escritor({ maximumFractionDigits: 2 });
const DECIMAL_DE_PAGINA = 4096;

// ── Los procesos ──

/** La ventana de una página: de puntos si no hay nada detrás, con el número del marco si se ve uno. */
function Ventana({
  pagina: { como, marco, laQuiere },
  id,
  leer,
  pieza,
}: {
  readonly pagina: PaginaDibujada;
  readonly id: string;
  readonly leer: (() => void) | undefined;
} & Pick<Props, 'pieza'>) {
  return (
    <span
      className="fal-ventana"
      data-como={como}
      data-la-quiere={si(laQuiere)}
      onClick={leer}
      {...pieza(id)}
    >
      {como === 'nada' ? <b /> : <b data-valor>{como === 'ceros' ? 'cero' : marco}</b>}
    </span>
  );
}

function queEs({ suya }: RegionDibujada): string {
  if (suya === null) return '';
  const { archivo, compartida, escribir } = suya;
  return [
    ...(archivo === null ? [] : [archivo.nombre]),
    ...(compartida ? ['compartida'] : []),
    ...(escribir ? [] : ['solo leer']),
  ].join(', ');
}

function Region({
  region,
  hoja: { proceso, suyo },
  estado,
  pieza,
  actuar,
}: { readonly region: RegionDibujada; readonly hoja: HojaDibujada } & Tocable) {
  const { nombre, paginas, suya } = region;
  if (suyo === null || suya === null) {
    // El sitio de una región que aún no se ha reservado, o que ya se ha soltado.
    return (
      <div className="fal-region" aria-hidden="true">
        <span className="fal-nombre" />
        <span className="fal-ventanas">
          {Array.from({ length: Math.min(paginas, PAGINAS_A_LA_VISTA) }, (_, indice) => (
            <i key={indice} className="fal-ventana" data-como="sitio" />
          ))}
        </span>
      </div>
    );
  }
  const id = idDeRegion(proceso, nombre);
  const dibujadas = paginasDibujadas(suyo, suya, estado.enCurso);
  const puede = actuar !== null && estado.enCurso === null;
  return (
    <div className="fal-region">
      <span className="fal-nombre" {...pieza(id)}>
        <b>{nombre}</b>
        <span>{queEs(region)}</span>
        {dibujadas.length < paginas && <span>{`${dibujadas.length} de ${paginas}`}</span>}
      </span>
      <span className="fal-ventanas">
        {dibujadas.map((pagina) => (
          <Ventana
            key={pagina.indice}
            pagina={pagina}
            id={`${id}/pagina-${pagina.indice}`}
            leer={
              puede
                ? () => {
                    actuar({
                      tipo: 'mandar',
                      orden: { tipo: 'leer', proceso, pagina: suya.inicio + pagina.indice },
                    });
                  }
                : undefined
            }
            pieza={pieza}
          />
        ))}
      </span>
    </div>
  );
}

function ElProceso({ hoja, ...tocable }: { readonly hoja: HojaDibujada } & Tocable) {
  const { proceso, suyo, regiones } = hoja;
  const { estado, pieza } = tocable;
  const { pedidas, tiene, paga } = loQueOcupa(estado, proceso);
  const fuera = laDeNadie(estado, proceso);
  const senal = suyo?.senal ?? null;
  return (
    <div className="fal-hoja" data-por-nacer={si(suyo === null)} data-senal={senal ?? undefined}>
      {suyo === null ? (
        <span className="fal-proceso" aria-hidden="true" />
      ) : (
        <span className="fal-proceso" {...pieza(idDeProceso(proceso))}>
          <b>{proceso}</b>
          <span data-valor>
            {senal ?? `tiene ${tiene} de ${pedidas}${paga === null ? '' : `, paga ${enCentesimas(paga)}`}`}
          </span>
          <i
            className="fal-palitos"
            style={conVariables({ '--menores': suyo.menores, '--mayores': suyo.mayores })}
          />
        </span>
      )}
      {fuera !== null && (
        <code className="fal-fuera">{`0x…${(fuera * DECIMAL_DE_PAGINA).toString(16).slice(-5)}`}</code>
      )}
      {regiones.map((region) => (
        <Region key={region.nombre} region={region} hoja={hoja} {...tocable} />
      ))}
    </div>
  );
}

// ── El fallo ──

const FASES = [
  ['region', 'región'],
  ['marco', 'marco'],
  ['enchufar', 'tabla'],
  ['repetir', 'repetir'],
] as const satisfies readonly (readonly [Fallo['fase'], string])[];

/** Por dónde va el sistema operativo. El sitio está siempre, para que nada se mueva al fallar. */
function ElFallo({ estado: { enCurso }, pieza }: SoloEstado) {
  const donde = enCurso === null ? -1 : FASES.findIndex(([fase]) => fase === enCurso.fase);
  return (
    <div
      className="fal-fallo"
      data-hay={si(enCurso !== null)}
      {...(enCurso === null ? { 'aria-hidden': true } : pieza('fallo'))}
    >
      <span className="fal-quien">
        {enCurso !== null &&
          `${enCurso.orden.proceso} espera. ${enCurso.porPermiso ? 'No puede escribir ahí' : 'La tabla no dice dónde está'}`}
      </span>
      {FASES.map(([fase, nombre], lugar) => (
        <span
          key={fase}
          className="fal-fase"
          data-vez={donde < 0 ? undefined : lugar < donde ? 'hecha' : lugar === donde ? 'toca' : 'falta'}
        >
          {nombre}
        </span>
      ))}
    </div>
  );
}

// ── La memoria ──

function Marco({
  dibujado: { marco, contenido, de, deArchivo, sucio, espera },
  pieza,
}: { readonly dibujado: MarcoDibujado } & Pick<Props, 'pieza'>) {
  return (
    <span
      className="fal-marco"
      data-libre={si(contenido === null)}
      data-de-archivo={si(deArchivo)}
      data-sucio={si(sucio)}
      data-espera={si(espera)}
      {...pieza(idDeMarco(marco))}
    >
      <span className="fal-numero">
        <span>{marco}</span>
        {contenido !== null && <span>{de.join('')}</span>}
      </span>
      {contenido !== null && <span data-valor>{contenido}</span>}
    </span>
  );
}

function Ram({ estado, pieza }: SoloEstado) {
  const dibujados = marcosDibujados(estado);
  const ocupados = dibujados.filter(({ contenido }) => contenido !== null).length;
  const leenCeros = estado.procesos.reduce(
    (suma, { tabla }) => suma + Object.values(tabla).filter(({ marco }) => marco === null).length,
    0,
  );
  return (
    <div className="fal-memoria">
      <span className="fal-ram" {...pieza('ram')}>
        <b>RAM</b>
        <span data-valor>{`${ocupados} de ${dibujados.length} marcos`}</span>
      </span>
      <span className="fal-ceros" data-se-usa={si(leenCeros > 0)} {...pieza(ID_DE_CEROS)}>
        ceros{leenCeros > 0 && <b data-valor>{`×${leenCeros}`}</b>}
      </span>
      <div className="fal-marcos" style={conVariables({ '--celdas': celdasDeRam(estado) })}>
        {dibujados.map((dibujado) => (
          <Marco key={dibujado.marco} dibujado={dibujado} pieza={pieza} />
        ))}
      </div>
    </div>
  );
}

// ── El disco ──

function Archivo({ nombre, estado, pieza }: { readonly nombre: string } & SoloEstado) {
  const paginas = estado.disco[nombre] ?? [];
  const enMemoria = estado.cache[nombre] ?? {};
  return (
    <div className="fal-archivo">
      <span className="fal-nombre" {...pieza(idDeArchivo(nombre))}>
        <b>{nombre}</b>
        <span data-valor>{`${Object.keys(enMemoria).length} de ${paginas.length} en la RAM`}</span>
      </span>
      <span className="fal-hojas">
        {paginas.map((contenido, pagina) => {
          const marco = enMemoria[pagina];
          if (paginas.length > PAGINAS_A_LA_VISTA && marco === undefined) return null;
          return (
            <span
              key={pagina}
              className="fal-pagina"
              data-en-memoria={si(marco !== undefined)}
              data-vieja={si(marco !== undefined && estado.marcos[marco]?.sucio === true)}
              {...pieza(idDePaginaDeArchivo(nombre, pagina))}
            >
              <span data-valor>{contenido}</span>
              {marco !== undefined && <small aria-hidden="true">{marco}</small>}
            </span>
          );
        })}
      </span>
    </div>
  );
}

// ── Las cuentas ──

/** Mide lo que una cifra. Los números crecen sin empujar a los de al lado. */
const HUECO_DE_CIFRA = '\u2007';

function Cuentas({ estado, pieza }: SoloEstado) {
  const { accesos, menores, mayores, aCero, copias, lecturasDeDisco, escriturasEnDisco } = estado.cuentas;
  const conDisco = Object.keys(estado.disco).length > 0;
  const veces: readonly (readonly [string, number])[] = [
    ['accesos', accesos],
    ['fallos menores', menores],
    ['mayores', mayores],
    ['a ceros', aCero],
    ['copiadas', copias],
    ...(conDisco
      ? ([
          ['del disco', lecturasDeDisco],
          ['al disco', escriturasEnDisco],
        ] as const)
      : []),
  ];
  const { tope } = loQueCabe(estado);
  return (
    <div className="fal-cuentas" {...pieza('cuentas')}>
      {Object.entries(tresCuentas(estado)).map(([nombre, paginas]) => (
        <span key={nombre} className="fal-cuenta" data-cual={nombre}>
          <span>{nombre}</span>
          <span className="fal-barra" aria-hidden="true">
            {paginas > 0 && <i style={conVariables({ '--cuantas': paginas, '--tope': tope })} />}
          </span>
          <b>{paginas}</b>
        </span>
      ))}
      <span className="fal-fallos" data-valor>
        {veces.map(([que, cuantas]) => `${que} ${String(cuantas).padStart(2, HUECO_DE_CIFRA)}`).join(', ')}
      </span>
    </div>
  );
}

// ── La lámina ──

function Vista({ estado, configuracion, pieza, actuar }: Props) {
  const tocable = { estado, pieza, actuar: configuracion.mandaElLector ? actuar : null };
  const archivos = Object.keys(estado.disco);
  const hojas = hojasDibujadas(estado);
  return (
    <div className="fal banco__desliza">
      <div className="fal-procesos" data-muchos={si(hojas.length > 2)}>
        {hojas.map((hoja) => (
          <ElProceso key={hoja.proceso} hoja={hoja} {...tocable} />
        ))}
      </div>
      <div className="fal-derecha">
        {(configuracion.detalle === 'pasos' || estado.enCurso !== null) && (
          <ElFallo estado={estado} pieza={pieza} />
        )}
        <Ram estado={estado} pieza={pieza} />
        {archivos.map((nombre) => (
          <Archivo key={nombre} nombre={nombre} estado={estado} pieza={pieza} />
        ))}
      </div>
      <Cuentas estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeFallos, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  ajustes,
});
