import type { CSSProperties } from 'react';
import { mesaDeLaTlb } from '#dominio/instrumentos/ins-tlb-y-recorrido/instrumento.ts';
import { hueco, idDePagina } from '#dominio/instrumentos/ins-tlb-y-recorrido/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { elBucle, elSiguienteEnSalir, paginasDibujadas, porRenglon } from './geometria.ts';
import type { PaginaDibujada } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeLaTlb>;
type SoloEstado = Pick<Props, 'estado' | 'pieza'>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

const conEspacios = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');

// ── Lo que lee el bucle ──

function Lectura({ estado, configuracion, pieza }: SoloEstado & Pick<Props, 'configuracion'>) {
  const { ultimo } = estado;
  return (
    <div className="tyr-lectura">
      <code className="tyr-bucle">
        {elBucle(configuracion).map((renglon) => (
          <span key={renglon}>{renglon}</span>
        ))}
      </code>
      <div className="tyr-direccion" {...pieza('direccion')}>
        <code data-valor>{ultimo?.nombre ?? 'nada'}</code>
        <span className="tyr-trozo" {...pieza('direccion/pagina')}>
          <span data-valor>{ultimo === null ? 'página' : `página ${ultimo.pagina}`}</span>
        </span>
        <span className="tyr-trozo" data-byte="" {...pieza('direccion/byte')}>
          <span data-valor>{ultimo === null ? 'byte' : `byte ${ultimo.byte}`}</span>
        </span>
      </div>
    </div>
  );
}

// ── La TLB ──

function Tlb({ estado, pieza }: SoloEstado) {
  const { entradas, reemplazo, ultimo } = estado;
  const sale = elSiguienteEnSalir(estado);
  const ocupados = entradas.filter((entrada) => entrada !== null).length;
  return (
    <div className="tyr-tlb">
      <div className="tyr-rotulo" {...pieza('tlb')}>
        <b>TLB</b>
        <span data-valor>{`${ocupados} de ${entradas.length}`}</span>
        <span className="tyr-regla">
          {reemplazo === 'al-azar' ? 'sale una al azar' : 'sale la más antigua'}
        </span>
      </div>
      <div className="tyr-huecos" style={conVariables({ '--por-renglon': porRenglon(entradas.length) })}>
        {entradas.map((entrada, lugar) => (
          <span
            key={hueco(lugar)}
            className="tyr-hueco"
            data-vacio={si(entrada === null)}
            data-usado={si(entrada !== null && entrada.pagina === ultimo?.pagina)}
            data-sale={si(sale === lugar)}
            {...pieza(hueco(lugar))}
          >
            {entrada !== null && (
              <>
                <span>{entrada.pagina}</span>
                <b data-valor>{entrada.marco}</b>
              </>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Las tablas ──

const TABLAS = ['PML4', 'PDPT', 'PD', 'PT'] as const;

/** Las cuatro lecturas de más. Solo se abren si la traducción no estaba. */
function Tablas({ estado, pieza }: SoloEstado) {
  const { fallos, ultimo } = estado;
  return (
    <div className="tyr-tablas" data-abiertas={si(ultimo?.acierto === false)} {...pieza('tablas')}>
      {TABLAS.map((nombre) => (
        <span key={nombre} className="tyr-tabla">
          {nombre}
        </span>
      ))}
      <span
        className="tyr-veces"
        data-valor
      >{`${conEspacios(fallos)} ${fallos === 1 ? 'vez' : 'veces'}`}</span>
    </div>
  );
}

// ── Los datos ──

function Pagina({ dibujada, pieza }: { readonly dibujada: PaginaDibujada } & Pick<Props, 'pieza'>) {
  const { pagina, hueco: suyo, leyendo, viene, barras, faltan } = dibujada;
  return (
    <span
      className="tyr-pagina"
      data-traducida={si(suyo !== null)}
      data-leyendo={si(leyendo)}
      data-viene={si(viene)}
      {...pieza(idDePagina(pagina))}
    >
      <b>{pagina}</b>
      <span className="tyr-barras" aria-hidden="true">
        {barras.map(({ falla, cuantas }, lugar) => (
          <i key={lugar} data-falla={si(falla)} style={conVariables({ '--cuantas': cuantas })} />
        ))}
        {faltan > 0 && <i data-falta="" style={conVariables({ '--cuantas': faltan })} />}
      </span>
    </span>
  );
}

function Paginas({ estado, pieza }: SoloEstado) {
  const paginas = paginasDibujadas(estado);
  return (
    <div
      className="tyr-paginas"
      style={conVariables({ '--por-renglon': porRenglon(paginas.length), '--todas': paginas.length })}
    >
      {paginas.map((dibujada) => (
        <Pagina key={dibujada.pagina} dibujada={dibujada} pieza={pieza} />
      ))}
    </div>
  );
}

// ── La cuenta ──

function Cuenta({ estado, pieza }: SoloEstado) {
  const { hechos, fallos, lecturas } = estado;
  const media = String(Math.round((1000 * lecturas) / Math.max(hechos, 1)) / 1000).replace('.', ',');
  const partes = [
    ['cuenta/aciertos', hechos - fallos, 'aciertos'],
    ['cuenta/fallos', fallos, 'fallos'],
    ['cuenta/lecturas', lecturas, 'lecturas'],
  ] as const;
  return (
    <div className="tyr-cuenta" {...pieza('cuenta')}>
      {partes.map(([id, cuantos, que]) => (
        <span key={id} className="tyr-parte" {...pieza(id)}>
          <b data-valor>{conEspacios(cuantos)}</b>
          <span>{que}</span>
        </span>
      ))}
      <span className="tyr-media">
        <b data-valor>{media}</b>
        <span>por entero</span>
      </span>
    </div>
  );
}

function Vista({ estado, configuracion, pieza }: Props) {
  return (
    <div className="tyr banco__desliza">
      <Lectura estado={estado} configuracion={configuracion} pieza={pieza} />
      <Tlb estado={estado} pieza={pieza} />
      <Tablas estado={estado} pieza={pieza} />
      <Paginas estado={estado} pieza={pieza} />
      <Cuenta estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeLaTlb, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  ajustes,
});
