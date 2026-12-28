import { avisos, callados } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import type { Puntero } from '#dominio/instrumentos/ins-etiquetas-de-memoria/estado.ts';
import { mesaDeLasEtiquetas } from '#dominio/instrumentos/ins-etiquetas-de-memoria/instrumento.ts';
import { idDePuntero } from '#dominio/instrumentos/ins-etiquetas-de-memoria/narracion.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { bitsDe, granosDibujados, historialDe, sitiosDePunteros, usoDe, veredicto } from './geometria.ts';
import type { GranoDibujado, Uso } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeLasEtiquetas>;
type SoloEstado = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Cuatro agujeros, uno por bit: dos etiquetas iguales se ven iguales sin leer el número. */
function Agujeros({ etiqueta }: { readonly etiqueta: number }) {
  return (
    <span className="etm-agujeros" aria-hidden="true">
      {bitsDe(etiqueta).map((uno, bit) => (
        <i key={bit} data-uno={si(uno)} />
      ))}
    </span>
  );
}

// ── La memoria ──

function Grano({
  grano,
  uso,
  pieza,
}: { readonly grano: GranoDibujado; readonly uso: Uso | null } & Pick<Props, 'pieza'>) {
  const { id, etiqueta, dueno, bytes, usado } = grano;
  return (
    <span
      className="etm-grano"
      data-libre={si(dueno === null)}
      data-usado={si(usado !== null)}
      {...pieza(id)}
    >
      <span className="etm-etiqueta">
        <b data-valor>{etiqueta}</b>
        <Agujeros etiqueta={etiqueta} />
      </span>
      <span className="etm-bytes" aria-hidden="true">
        {bytes.map((como, byte) => (
          <i
            key={byte}
            data-como={como}
            data-usado={uso !== null && byte === usado ? veredicto(uso) : undefined}
          />
        ))}
      </span>
      <span className="etm-dueno">{dueno ?? 'libre'}</span>
    </span>
  );
}

function Memoria({ estado, uso, pieza }: SoloEstado & { readonly uso: Uso | null }) {
  const ocupados = estado.granos.filter(({ dueno }) => dueno !== null).length;
  return (
    <div className="etm-memoria" {...pieza('memoria')}>
      <span className="etm-rotulo">
        memoria <span data-valor>{`${ocupados} de ${estado.granos.length} granos`}</span>
      </span>
      {granosDibujados(estado, uso).map((grano) => (
        <Grano key={grano.id} grano={grano} uso={uso} pieza={pieza} />
      ))}
    </div>
  );
}

// ── Los punteros ──

function ElPuntero({
  puntero,
  usado,
  pieza,
}: { readonly puntero: Puntero; readonly usado: boolean } & Pick<Props, 'pieza'>) {
  const { nombre, etiqueta, bytes, vivo } = puntero;
  return (
    <span
      className="etm-puntero"
      data-viejo={si(!vivo)}
      data-usado={si(usado)}
      {...pieza(idDePuntero(nombre))}
    >
      <span className="etm-etiqueta">
        <b data-valor>{etiqueta}</b>
        <Agujeros etiqueta={etiqueta} />
      </span>
      <b className="etm-nombre">{nombre}</b>
      <span className="etm-tamano">{`${bytes} B`}</span>
    </span>
  );
}

function Punteros({ estado, uso, pieza }: SoloEstado & { readonly uso: Uso | null }) {
  return (
    <div className="etm-punteros" {...pieza('punteros')}>
      <span className="etm-rotulo">punteros</span>
      {sitiosDePunteros(estado).map((puntero, lugar) =>
        puntero === null ? (
          <span key={lugar} className="etm-puntero" data-falta="" aria-hidden="true" />
        ) : (
          <ElPuntero
            key={puntero.nombre}
            puntero={puntero}
            usado={uso?.puntero === puntero.nombre}
            pieza={pieza}
          />
        ),
      )}
    </div>
  );
}

// ── La comparación ──

const DICE = { bien: 'pasa', avisa: 'avisa', calla: 'nadie avisa' } as const;

/** Lo que hace el procesador en cada uso: poner una etiqueta al lado de la otra. */
function Comparacion({ uso }: { readonly uso: Uso | null }) {
  if (uso === null) return <div className="etm-uso" data-nada="" aria-hidden="true" />;
  const { puntero, byte, delPuntero, deLaMemoria } = uso;
  const como = veredicto(uso);
  return (
    <div className="etm-uso" data-como={como}>
      <span>{`byte ${byte} de ${puntero}`}</span>
      <span className="etm-frente">
        <Agujeros etiqueta={delPuntero} />
        <b>{delPuntero === deLaMemoria ? '=' : '≠'}</b>
        <Agujeros etiqueta={deLaMemoria} />
      </span>
      <strong>{DICE[como]}</strong>
    </div>
  );
}

// ── La cuenta ──

function Cuenta({ estado, pieza }: SoloEstado) {
  const historial = historialDe(estado);
  return (
    <div className="etm-cuenta" {...pieza('cuenta')}>
      <span>
        errores: <b data-valor>{`${avisos(estado)} con aviso`}</b>
        <b>{`, ${callados(estado)} sin él`}</b>
      </span>
      <span className="etm-historial" aria-hidden="true">
        {historial.map((calla, lugar) => (
          <i key={lugar} data-calla={si(calla)} />
        ))}
      </span>
    </div>
  );
}

function Vista({ estado, sucesos, pieza }: Props) {
  const uso = usoDe(sucesos);
  return (
    <div className="etm banco__desliza">
      <Memoria estado={estado} uso={uso} pieza={pieza} />
      <Punteros estado={estado} uso={uso} pieza={pieza} />
      <Comparacion uso={uso} />
      <Cuenta estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeLasEtiquetas, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  ajustes,
});
