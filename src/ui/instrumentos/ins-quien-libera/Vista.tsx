import type { CSSProperties } from 'react';
import { insQuienLibera } from '#dominio/instrumentos/ins-quien-libera/instrumento.ts';
import { huecosDe } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import type { Configuracion, Fin } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import { renglones } from '#dominio/instrumentos/ins-quien-libera/piezas.ts';
import { enC, PROGRAMA } from '#dominio/instrumentos/ins-quien-libera/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useALaVista } from '../comun/a-la-vista.ts';
import { dibujar } from './geometria.ts';
import type { Dibujado, Vida } from './geometria.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof insQuienLibera>;
type ConPieza = Pick<Props, 'pieza'>;
type Renglon = ReturnType<typeof renglones>[number];

const conNumeros = (
  numeros: Readonly<Record<`--${string}`, number>>,
): CSSProperties & Readonly<Record<`--${string}`, number>> => numeros;

const Aspa = () => (
  <svg className="libera-aspa" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 2.4L10 9.8M9.7 2L2.3 10" />
  </svg>
);

/* — El programa ———————————————————————————————————————————————————————————— */

/** Los papelitos con un `free` que caben en un hueco. Los puestos van primero, en el orden en que se ejecutan. */
function Papelitos({
  hueco,
  puestos,
  visibles,
  actuar,
}: {
  readonly hueco: string;
  readonly puestos: readonly string[];
  readonly visibles: readonly string[];
} & Pick<Props, 'actuar'>) {
  const enOrden = [...puestos, ...visibles.filter((variable) => !puestos.includes(variable))];
  return (
    <span className="libera-papelitos">
      {enOrden.map((variable) => {
        const puesto = puestos.includes(variable);
        const escrito = `free(${variable})`;
        return actuar === null ? (
          // Los que no están puestos no se leen, pero ocupan: al contestar la pregunta salen, y nada se mueve.
          <code key={variable} data-guardado={puesto ? undefined : ''}>
            {escrito}
          </code>
        ) : (
          <button
            key={variable}
            type="button"
            aria-pressed={puesto}
            aria-label={`${escrito}; en el hueco ${hueco}`}
            onClick={(evento) => {
              evento.preventDefault();
              actuar({ tipo: 'poner', hueco, variable });
            }}
          >
            {escrito}
          </button>
        );
      })}
    </span>
  );
}

function Linea({
  renglon,
  fila,
  dibujado: { ultima, siguiente, dados },
  configuracion,
  pieza,
  actuar,
}: {
  readonly renglon: Renglon;
  readonly fila: number;
  readonly dibujado: Dibujado;
  readonly configuracion: Configuracion;
} & Pick<Props, 'pieza' | 'actuar'>) {
  const cuando = fila === ultima ? 'ahora' : dados.some((dado) => dado.fila === fila) ? 'hecha' : undefined;
  const comun = {
    className: 'libera-linea',
    'data-cuando': cuando,
    'data-toca': fila === siguiente ? '' : undefined,
    'data-dentro': renglon.enLaSalida ? '' : undefined,
    style: conNumeros({ '--fila': fila }),
  };
  if ('hueco' in renglon) {
    return (
      <div {...comun} data-hueco="">
        <span
          className="libera-hueco"
          data-vacio={renglon.liberan.length === 0 ? '' : undefined}
          {...pieza(renglon.id)}
        >
          {renglon.hueco}
        </span>
        <Papelitos
          hueco={renglon.hueco}
          puestos={renglon.liberan}
          visibles={huecosDe(configuracion.lineas).get(renglon.hueco) ?? []}
          actuar={actuar}
        />
      </div>
    );
  }
  const { falla } = configuracion;
  return (
    <div {...comun}>
      <code {...pieza(renglon.id)}>{enC(renglon.linea)}</code>
      {renglon.linea.hace === 'si-falla' &&
        (actuar === null ? (
          <span className="libera-camino">{falla ? 'falla' : 'no falla'}</span>
        ) : (
          <button
            type="button"
            className="libera-camino"
            aria-pressed={falla}
            onClick={(evento) => {
              evento.preventDefault();
              actuar({ tipo: 'camino', falla: !falla });
            }}
          >
            {falla ? 'falla' : 'no falla'}
          </button>
        ))}
    </div>
  );
}

/** «a», «a y b», «a, b y c». */
const EN_LISTA = new Intl.ListFormat('es', { type: 'conjunction' });

function comoAcaba(fin: Fin): string {
  switch (fin.como) {
    case 'limpio':
      return 'acaba y no pierde nada';
    case 'fuga':
      return fin.trozos.length === 1
        ? `acaba y pierde el trozo de ${EN_LISTA.format(fin.trozos)}`
        : `acaba y pierde los de ${EN_LISTA.format(fin.trozos)}`;
    case 'doble-liberacion':
      return 'se para: lo libera otra vez';
    case 'uso-tras-liberar':
      return 'se para: usa algo liberado';
  }
}

/* — Los trozos ———————————————————————————————————————————————————————————— */

function VidaDibujada({ vida, cierre, pieza }: { readonly vida: Vida; readonly cierre: number } & ConPieza) {
  const { id, columna, desde, hasta, liberado, perdido, etiquetas, prestado, colgandoHasta, tropiezo } = vida;
  const enFila = (fila: number) => conNumeros({ '--fila': fila, '--columna': columna });
  return (
    <>
      {colgandoHasta !== null && (
        <span
          className="libera-colgando"
          style={{ ...enFila(hasta), ...conNumeros({ '--largo': colgandoHasta - hasta + 1 }) }}
          aria-hidden="true"
        />
      )}
      <span
        className="libera-trozo"
        data-liberado={liberado ? '' : undefined}
        data-perdido={perdido ? '' : undefined}
        style={{
          ...enFila(desde),
          ...conNumeros({ '--largo': (perdido ? cierre : hasta) - desde + 1 }),
        }}
        {...pieza(id)}
      />
      {prestado.map((fila) => (
        <span key={fila} className="libera-prestado" style={enFila(fila)} aria-hidden="true" />
      ))}
      {etiquetas.map((etiqueta) => (
        <span
          key={etiqueta.id}
          className="libera-variable"
          data-colgando={liberado ? '' : undefined}
          style={enFila(etiqueta.fila)}
          {...pieza(etiqueta.id)}
        >
          <span>{etiqueta.nombre}</span>
        </span>
      ))}
      {tropiezo !== null && (
        <span className="libera-tropiezo" style={enFila(tropiezo)} aria-hidden="true">
          <Aspa />
        </span>
      )}
    </>
  );
}

function Vista({ estado, paso, pieza, actuar }: Props) {
  const trozo = useALaVista<HTMLDivElement>('[data-cuando="ahora"]', paso);
  const { configuracion, fin } = estado;
  const dibujado = dibujar(estado);
  const { cierre, columnas, vidas, ultima, siguiente } = dibujado;
  const conFranja = [ultima, fin === null ? null : cierre].filter((fila) => fila !== null);
  return (
    <div ref={trozo} className="libera banco__desliza">
      <div className="libera-hoja" style={conNumeros({ '--columnas': columnas, '--filas': cierre })}>
        {/* La franja llega hasta las barras, para que se vea qué trozo toca ese renglón. */}
        {conFranja.map((fila) => (
          <span
            key={fila}
            className="libera-franja"
            style={conNumeros({ '--fila': fila })}
            aria-hidden="true"
          />
        ))}
        <span className="libera-raya" style={conNumeros({ '--fila': cierre })} aria-hidden="true" />
        <div className="libera-programa" {...pieza(PROGRAMA)}>
          {renglones(configuracion).map((renglon, i) => (
            <Linea
              key={renglon.id}
              renglon={renglon}
              fila={i + 1}
              dibujado={dibujado}
              configuracion={configuracion}
              pieza={pieza}
              actuar={actuar}
            />
          ))}
          <p
            className="libera-linea libera-cierre"
            data-cuando={fin === null ? undefined : 'ahora'}
            data-toca={siguiente === cierre ? '' : undefined}
            style={conNumeros({ '--fila': cierre })}
          >
            {fin === null ? <code>{'}'}</code> : <b>{comoAcaba(fin)}</b>}
          </p>
        </div>
        {vidas.map((vida) => (
          <VidaDibujada key={vida.id} vida={vida} cierre={cierre} pieza={pieza} />
        ))}
      </div>
    </div>
  );
}

export default registrarVista(insQuienLibera, { Vista, altoFijo: true, viajes: viajesDe });
