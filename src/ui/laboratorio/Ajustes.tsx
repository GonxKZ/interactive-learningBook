/** Lo que se puede cambiar antes de empezar. Cada cambio vuelve al paso 0 con la configuración nueva. */
import { useId, useMemo, useState } from 'react';
import { Aspa } from '../libro/papel/Casilla.tsx';
import { anchoQuePiden } from '../libro/papel/lenguetas.ts';
import { Marcado } from '../texto/Marcado.tsx';
import { Hueco } from './Hueco.tsx';
import { Molde } from './Molde.tsx';
import type { Ajuste } from './vista.ts';

/** Con `moviendo`, el valor es uno de los que da ese ajuste mientras se arrastra. */
type AlCambiar<Configuracion> = (
  cambiar: (configuracion: Configuracion) => Configuracion,
  moviendo?: string,
) => void;

interface PropsDeAjuste<Configuracion, Suyo> {
  readonly ajuste: Suyo;
  readonly configuracion: Configuracion;
  /** Con dos historias a la vez, el cambio se aplica a la configuración de cada una. */
  readonly alCambiar: AlCambiar<Configuracion>;
}

type DeClase<Configuracion, Clase extends Ajuste<Configuracion>['clase']> = Extract<
  Ajuste<Configuracion>,
  { readonly clase: Clase }
>;

function Elegir<Configuracion>({
  ajuste,
  configuracion,
  alCambiar,
}: PropsDeAjuste<Configuracion, DeClase<Configuracion, 'elegir'>>) {
  const grupo = useId();
  const actual = ajuste.leer(configuracion);
  return (
    <fieldset className="banco-ajuste banco-ajuste--elegir">
      <legend>
        <Marcado texto={ajuste.rotulo} />
      </legend>
      <span className="lenguetas" data-piden={anchoQuePiden(ajuste.opciones.map(({ rotulo }) => rotulo))}>
        {ajuste.opciones.map(({ valor, rotulo }) => (
          <label key={valor} className="lengueta">
            <input
              type="radio"
              name={grupo}
              value={valor}
              checked={valor === actual}
              onChange={() => {
                alCambiar((suya) => ajuste.poner(suya, valor));
              }}
            />
            <span>
              <Marcado texto={rotulo} />
            </span>
            {/* La elegida va en negrita y ocupa más: todas guardan ese sitio. */}
            <span className="banco-ajuste__en-negrita" aria-hidden="true">
              <Molde texto={rotulo} />
            </span>
          </label>
        ))}
      </span>
      {ajuste.ayuda !== undefined && (
        <p className="banco-ajuste__ayuda">
          <Marcado texto={ajuste.ayuda} />
        </p>
      )}
    </fieldset>
  );
}

/** Valores de un ajuste que se escriben para saber cuál es el más largo. */
const MEDIDOS = 200;

/** Lo que más ocupa de todo lo que puede poner al lado del rótulo. Con ese sitio, el rótulo se parte siempre igual. */
function elValorMasLargo<Configuracion>({
  minimo,
  maximo,
  salto = 1,
  escribir = String,
}: DeClase<Configuracion, 'numero'>): string {
  const saltos = Math.floor((maximo - minimo) / salto);
  const cada = Math.max(1, Math.ceil(saltos / MEDIDOS));
  return Array.from({ length: Math.floor(saltos / cada) + 1 }, (_, lugar) => minimo + lugar * cada * salto)
    .concat(minimo + saltos * salto)
    .map(escribir)
    .reduce((largo, uno) => (uno.length > largo.length ? uno : largo), '');
}

function Numero<Configuracion>({
  ajuste,
  configuracion,
  alCambiar,
}: PropsDeAjuste<Configuracion, DeClase<Configuracion, 'numero'>>) {
  const id = useId();
  const actual = ajuste.leer(configuracion);
  const escrito = ajuste.escribir?.(actual) ?? String(actual);
  const masLargo = useMemo(() => elValorMasLargo(ajuste), [ajuste]);
  return (
    <div className="banco-ajuste banco-ajuste--numero">
      <label htmlFor={id}>
        <Marcado texto={ajuste.rotulo} />
      </label>
      <output htmlFor={id}>
        <span className="banco-ajuste__molde" data-molde={masLargo} aria-hidden="true" />
        <span>{escrito}</span>
      </output>
      <input
        id={id}
        type="range"
        min={ajuste.minimo}
        max={ajuste.maximo}
        step={ajuste.salto ?? 1}
        value={actual}
        aria-valuetext={escrito}
        onChange={(evento) => {
          const valor = evento.target.valueAsNumber;
          alCambiar((suya) => ajuste.poner(suya, valor), ajuste.id);
        }}
      />
      {ajuste.ayuda !== undefined && (
        <p className="banco-ajuste__ayuda">
          <Marcado texto={ajuste.ayuda} />
        </p>
      )}
    </div>
  );
}

function Activar<Configuracion>({
  ajuste,
  configuracion,
  alCambiar,
}: PropsDeAjuste<Configuracion, DeClase<Configuracion, 'activar'>>) {
  return (
    <div className="banco-ajuste banco-ajuste--activar">
      <label className="casilla">
        <input
          type="checkbox"
          checked={ajuste.leer(configuracion)}
          onChange={(evento) => {
            const valor = evento.target.checked;
            alCambiar((suya) => ajuste.poner(suya, valor));
          }}
        />
        <Aspa />
        <span>
          <Marcado texto={ajuste.rotulo} />
        </span>
      </label>
      {ajuste.ayuda !== undefined && (
        <p className="banco-ajuste__ayuda">
          <Marcado texto={ajuste.ayuda} />
        </p>
      )}
    </div>
  );
}

const esError = (valor: unknown): valor is { readonly error: string } =>
  typeof valor === 'object' && valor !== null && 'error' in valor && typeof valor.error === 'string';

/** Por qué no vale lo que se ha escrito. Lleva las marcas del libro, como cualquier otra frase suya. */
export function Aviso({ id, texto }: { readonly id: string; readonly texto: string }) {
  return (
    <p className="banco-ajuste__error" id={id} role="alert">
      <Marcado texto={texto} />
    </p>
  );
}

function Texto<Configuracion>({
  ajuste,
  configuracion,
  alCambiar,
}: PropsDeAjuste<Configuracion, DeClase<Configuracion, 'texto'>>) {
  const id = useId();
  const actual = ajuste.leer(configuracion);
  // Si la configuración cambia por otro lado, como al deshacer, lo que se estaba escribiendo ya no vale.
  const [borrador, escribir] = useState({ base: actual, texto: actual });
  const escrito = borrador.base === actual ? borrador.texto : actual;
  const [error, senalarError] = useState<string | null>(null);
  return (
    <form
      className="banco-ajuste banco-ajuste--texto"
      onSubmit={(evento) => {
        evento.preventDefault();
        const nueva = ajuste.poner(configuracion, escrito);
        if (esError(nueva)) senalarError(nueva.error);
        else {
          senalarError(null);
          alCambiar((suya) => {
            const cambiada = ajuste.poner(suya, escrito);
            return esError(cambiada) ? suya : cambiada;
          });
        }
      }}
    >
      <label htmlFor={id}>
        <Marcado texto={ajuste.rotulo} />
      </label>
      <textarea
        id={id}
        rows={ajuste.renglones}
        spellCheck={false}
        value={escrito}
        aria-invalid={error !== null}
        aria-describedby={error === null ? undefined : `${id}-error`}
        onChange={(evento) => {
          escribir({ base: actual, texto: evento.target.value });
          senalarError(null);
        }}
      />
      <button type="submit" className="toque">
        Empezar con esto
      </button>
      {/* Lo que está mal escrito se dice donde está la ayuda, que pasa detrás si no caben las dos. */}
      <Hueco
        leido={error ?? ''}
        moldes={
          ajuste.ayuda !== undefined && (
            <p className="banco-ajuste__ayuda">
              <Molde texto={ajuste.ayuda} />
            </p>
          )
        }
      >
        {error !== null && <Aviso id={`${id}-error`} texto={error} />}
        {ajuste.ayuda !== undefined && (
          <p className="banco-ajuste__ayuda">
            <Marcado texto={ajuste.ayuda} />
          </p>
        )}
      </Hueco>
    </form>
  );
}

function Control<Configuracion>({ ajuste, ...resto }: PropsDeAjuste<Configuracion, Ajuste<Configuracion>>) {
  switch (ajuste.clase) {
    case 'elegir':
      return <Elegir ajuste={ajuste} {...resto} />;
    case 'numero':
      return <Numero ajuste={ajuste} {...resto} />;
    case 'activar':
      return <Activar ajuste={ajuste} {...resto} />;
    case 'texto':
      return <Texto ajuste={ajuste} {...resto} />;
  }
}

export function Ajustes<Configuracion>({
  apagados,
  ajustes,
  configuracion,
  alCambiar,
}: {
  readonly apagados: boolean;
  readonly ajustes: readonly Ajuste<Configuracion>[];
  readonly configuracion: Configuracion;
  readonly alCambiar: AlCambiar<Configuracion>;
}) {
  return (
    <fieldset
      className="banco-ajustes"
      disabled={apagados}
      aria-label="Lo que puedes cambiar antes de empezar"
    >
      {/* El que ahora no tiene sentido se queda en su sitio, apagado: si apareciera después, empujaría el dibujo. */}
      {ajustes.map((ajuste) => (
        <fieldset
          key={ajuste.id}
          disabled={!(ajuste.disponible?.(configuracion) ?? true)}
          role="presentation"
        >
          <Control ajuste={ajuste} configuracion={configuracion} alCambiar={alCambiar} />
        </fieldset>
      ))}
    </fieldset>
  );
}
