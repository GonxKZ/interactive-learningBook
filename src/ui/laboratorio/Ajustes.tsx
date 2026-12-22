/** Lo que se puede cambiar antes de empezar. Cada cambio vuelve al paso 0 con la configuración nueva. */
import { useId, useState } from 'react';
import { Aspa } from '../libro/papel/Casilla.tsx';
import { anchoQuePiden } from '../libro/papel/lenguetas.ts';
import { Marcado } from '../texto/Marcado.tsx';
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

function Numero<Configuracion>({
  ajuste,
  configuracion,
  alCambiar,
}: PropsDeAjuste<Configuracion, DeClase<Configuracion, 'numero'>>) {
  const id = useId();
  const actual = ajuste.leer(configuracion);
  const escrito = ajuste.escribir?.(actual) ?? String(actual);
  return (
    <div className="banco-ajuste banco-ajuste--numero">
      <label htmlFor={id}>
        <Marcado texto={ajuste.rotulo} />
      </label>
      <output htmlFor={id}>{escrito}</output>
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
      {error !== null && (
        <p className="banco-ajuste__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="toque">
        Empezar con esto
      </button>
      {ajuste.ayuda !== undefined && (
        <p className="banco-ajuste__ayuda">
          <Marcado texto={ajuste.ayuda} />
        </p>
      )}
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
  const disponibles = ajustes.filter(({ disponible }) => disponible?.(configuracion) ?? true);
  if (disponibles.length === 0) return null;
  return (
    <fieldset
      className="banco-ajustes"
      disabled={apagados}
      aria-label="Lo que puedes cambiar antes de empezar"
    >
      {disponibles.map((ajuste) => (
        <Control key={ajuste.id} ajuste={ajuste} configuracion={configuracion} alCambiar={alCambiar} />
      ))}
    </fieldset>
  );
}
