import type { CSSProperties } from 'react';
import {
  cuantas,
  loQueToca,
  marcoDe,
  sinGuardarNada,
} from '#dominio/instrumentos/ins-recorrido-bidimensional/estado.ts';
import { mesaDelRecorridoAnidado } from '#dominio/instrumentos/ins-recorrido-bidimensional/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { filasDibujadas, lineasTomadas } from './geometria.ts';
import type { Casilla, Fila } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDelRecorridoAnidado>;
type SoloEstado = Pick<Props, 'estado' | 'pieza'>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

// ── La dirección ──

/** Las líneas que hay que tomar en las tablas del invitado. Las que ya se han tomado van en negro. */
function Direccion({ estado, pieza }: SoloEstado) {
  const { paginas, cual } = estado;
  const tomadas = lineasTomadas(estado);
  return (
    <div className="rec-direccion" {...pieza('direccion')}>
      <span data-valor>{paginas.length === 1 ? 'página' : `página ${cual + 1} de ${paginas.length}`}</span>
      <code>
        {(paginas[cual] ?? []).map((linea, nivel) => (
          <span key={nivel} data-tomada={si(nivel < tomadas)}>
            {linea}
          </span>
        ))}
      </code>
    </div>
  );
}

// ── La cuadrícula ──

function LaCasilla({ casilla, pieza }: { readonly casilla: Casilla } & Pick<Props, 'pieza'>) {
  const { id, como, delInvitado, linea, ahora, toca } = casilla;
  return (
    <span
      className="rec-casilla"
      data-como={como}
      data-invitado={si(delInvitado)}
      data-ahora={si(ahora)}
      data-toca={si(toca)}
      {...pieza(id)}
    >
      {linea !== null && <span data-valor>{linea}</span>}
    </span>
  );
}

function LaFila({
  fila,
  llega,
  pieza,
}: { readonly fila: Fila; readonly llega: boolean } & Pick<Props, 'pieza'>) {
  const { id, nombre, fisica, marco, sobra, esElDato, casillas } = fila;
  return (
    <div className="rec-fila" data-sobra={si(sobra)} {...pieza(id)}>
      <span className="rec-que">{nombre}</span>
      <span className="rec-donde">
        {fisica !== null && <b data-valor>{marco === null ? fisica : `${fisica} → ${marco}`}</b>}
      </span>
      {casillas.map((casilla) => (
        <LaCasilla key={casilla.id} casilla={casilla} pieza={pieza} />
      ))}
      {esElDato && (
        <span className="rec-dato" data-llega={si(llega)} aria-hidden="true">
          dato
        </span>
      )}
    </div>
  );
}

function Cuadricula({ estado, pieza }: SoloEstado) {
  const { anfitrion } = estado;
  const llega = loQueToca(estado) === null;
  return (
    <div className="rec-cuadricula" style={conVariables({ '--columnas': anfitrion + 1 })}>
      <div className="rec-cabeza" aria-hidden="true">
        <span className="rec-que">dónde está</span>
        <span className="rec-lados">
          {anfitrion > 0 && <span>hipervisor</span>}
          <span>invitado</span>
        </span>
      </div>
      {filasDibujadas(estado).map((fila) => (
        <LaFila key={fila.id} fila={fila} llega={llega} pieza={pieza} />
      ))}
    </div>
  );
}

// ── Lo que recuerda el procesador ──

/** La última que se ha apuntado, con el marco en el que está. */
const laFisica = (fisica: number | undefined): string =>
  fisica === undefined ? '' : `${fisica} → ${marcoDe(fisica)}`;

function Guardado({ estado, pieza }: SoloEstado) {
  const { guarda, fisicas, tablas } = estado;
  const partes = [
    ['guardado/fisicas', guarda.fisicas, fisicas.length, 'marcos', laFisica(fisicas.at(-1))],
    ['guardado/tablas', guarda.tablas, tablas.length, 'tablas', tablas.at(-1) ?? ''],
  ] as const;
  return (
    <div className="rec-guardado" {...pieza('guardado')}>
      <span className="rec-rotulo">recuerda</span>
      {partes.map(([id, puede, cuantos, que, ultima]) => (
        <span key={id} className="rec-parte" data-apagada={si(!puede)} {...pieza(id)}>
          <span>{que}</span>
          <b data-valor>{puede ? cuantos : 'no'}</b>
          <span className="rec-fichas" aria-hidden="true">
            {Array.from({ length: cuantos }, (_, cual) => (
              <i key={cual} />
            ))}
          </span>
          <code>{ultima}</code>
        </span>
      ))}
    </div>
  );
}

// ── La cuenta ──

function Cuenta({ estado, pieza }: SoloEstado) {
  const { lecturas } = estado;
  const esta = lecturas.at(-1) ?? 0;
  const ahorradas = cuantas(estado, 'ahorrada');
  const todas = lecturas.reduce((suma, una) => suma + una, 0);
  return (
    <div className="rec-cuenta" {...pieza('cuenta')}>
      <span className="rec-parte" {...pieza('cuenta/esta')}>
        <b data-valor>{esta}</b>
        <span>{`de ${sinGuardarNada(estado)} lecturas`}</span>
        <span className="rec-ahorro">{ahorradas === 0 ? '' : `${ahorradas} ahorradas`}</span>
      </span>
      <span className="rec-parte" {...pieza('cuenta/todas')}>
        <b data-valor>{todas}</b>
        <span>{lecturas.length === 1 ? 'en 1 página' : `en ${lecturas.length} páginas`}</span>
      </span>
    </div>
  );
}

function Vista({ estado, pieza }: Props) {
  return (
    <div className="rec banco__desliza">
      <Direccion estado={estado} pieza={pieza} />
      <Cuadricula estado={estado} pieza={pieza} />
      <Guardado estado={estado} pieza={pieza} />
      <Cuenta estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelRecorridoAnidado, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  ajustes,
});
