/**
 * La tira de memoria, con la lectura que está puesta encima, como un marco sobre los bytes que usa: cada letra es tan ancha
 * como los suyos, y en un entero cada byte dice por cuánto se multiplica. Debajo están las ocho lecturas a la vez, y un hilo
 * baja de la tira a la que está puesta. Lo que se escribe a mano se guarda en la tira.
 */
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { casillas } from '#dominio/instrumentos/ins-visor-de-bytes/casillas.ts';
import type { Casilla } from '#dominio/instrumentos/ins-visor-de-bytes/casillas.ts';
import { guardar, loQuePone } from '#dominio/instrumentos/ins-visor-de-bytes/escrito.ts';
import { LECTURAS } from '#dominio/instrumentos/ins-visor-de-bytes/estado.ts';
import type {
  AccionDelVisor,
  ConfiguracionDelVisor,
  EstadoDelVisor,
  Lectura,
  SucesoDelVisor,
} from '#dominio/instrumentos/ins-visor-de-bytes/estado.ts';
import { instrumento, losDosOrdenes } from '#dominio/instrumentos/ins-visor-de-bytes/instrumento.ts';
import { esTexto, leer, nombreDe, valorDe } from '#dominio/instrumentos/ins-visor-de-bytes/lecturas.ts';
import { cambiaLosBytes, motor } from '#dominio/instrumentos/ins-visor-de-bytes/motor.ts';
import { enHexadecimal } from '#dominio/instrumentos/ins-visor-de-bytes/numeros.ts';
import { sinMarcas } from '#ui/laboratorio/atributos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropiedadesDeVista } from '#ui/laboratorio/vista.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';

type Props = PropiedadesDeVista<ConfiguracionDelVisor, EstadoDelVisor, AccionDelVisor, SucesoDelVisor>;
type Actuar = NonNullable<Props['actuar']>;

const TIPO: Readonly<Record<Lectura, string>> = {
  u8: 'uint8_t',
  u16: 'uint16_t',
  u32: 'uint32_t',
  u64: 'uint64_t',
  f32: 'float',
  f64: 'double',
  'latin-1': 'Latin-1',
  'utf-8': 'UTF-8',
};

/** Cuántas casillas hay desde esta hasta el final de su renglón, con ocho por renglón y con cuatro. */
const enSuRenglon = (lugar: number, cuantos: number): Medidas => ({
  '--en-ocho': Math.min(cuantos, 8 - (lugar % 8)),
  '--en-cuatro': Math.min(cuantos, 4 - (lugar % 4)),
});

function LoQueDice({
  casilla: { clase, dice, cuantos },
  lugar,
}: {
  readonly casilla: Casilla;
  readonly lugar: number;
}) {
  if (clase === 'fin') return <i className="visor-dice">fin</i>;
  if (clase === 'error') return <i className="visor-dice">?</i>;
  if (clase === 'letra') {
    return (
      <i
        className="visor-dice"
        data-largo={dice.startsWith('‹') ? '' : undefined}
        style={enSuRenglon(lugar, cuantos)}
      >
        {dice}
      </i>
    );
  }
  return (
    <i className="visor-dice">
      {clase === 'peso' && <span className="visor-por">×</span>}
      {dice}
    </i>
  );
}

function Tira({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { bytes, cursor } = estado;
  return (
    <div className="visor-tira" {...pieza('tira')}>
      {casillas(estado).map((casilla, lugar) => (
        <div key={lugar} className="visor-lugar" data-cursor={lugar === cursor ? '' : undefined}>
          <span
            className="visor-byte"
            data-clase={casilla.clase ?? undefined}
            data-empieza={casilla.empieza ? '' : undefined}
            data-acaba={casilla.acaba ? '' : undefined}
            {...pieza(`tira/byte-${lugar}`)}
          >
            <LoQueDice casilla={casilla} lugar={lugar} />
            <b data-valor>{enHexadecimal(bytes[lugar] ?? 0)}</b>
          </span>
          {actuar === null || lugar === cursor ? (
            <span className="visor-numero">{lugar}</span>
          ) : (
            <button
              type="button"
              className="visor-numero"
              aria-label={`Lee desde el byte ${lugar}`}
              onClick={() => {
                actuar({ tipo: 'ir-a', lugar });
              }}
            >
              {lugar}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function Lecturas({
  estado,
  pieza,
  relacion,
  actuar,
  conOrden,
}: Pick<Props, 'estado' | 'pieza' | 'relacion' | 'actuar'> & { readonly conOrden: boolean }) {
  const { como, cursor, orden } = estado;
  const otro = orden === 'little' ? 'big' : 'little';
  return (
    <div className="visor-lecturas" {...pieza('lecturas')}>
      <span
        className="visor-hilo"
        aria-hidden="true"
        style={{ gridRow: `1 / span ${LECTURAS.indexOf(como) + 2}` }}
        {...relacion('tira', 'lecturas')}
      />
      <p className="visor-desde">
        Desde el byte {cursor}, en{' '}
        {actuar === null || !conOrden ? (
          `${orden}-endian`
        ) : (
          <button
            type="button"
            className="toque"
            aria-label={`${orden}-endian. Cambia a ${otro}-endian`}
            onClick={() => {
              actuar({ tipo: 'ordenar', orden: otro });
            }}
          >
            {orden}-endian
          </button>
        )}
      </p>
      {LECTURAS.map((lectura) => {
        const puesta = lectura === como;
        return (
          <div key={lectura} className="visor-lectura" data-actual={puesta ? '' : undefined}>
            {actuar === null || puesta ? (
              <span className="visor-tipo">{TIPO[lectura]}</span>
            ) : (
              <button
                type="button"
                className="visor-tipo toque"
                aria-label={`${TIPO[lectura]}, ${nombreDe(lectura)}`}
                onClick={() => {
                  actuar({ tipo: 'leer-como', como: lectura });
                }}
              >
                {TIPO[lectura]}
              </button>
            )}
            <i aria-hidden="true" />
            <span className="visor-sale" {...pieza(`lecturas/${lectura}`)}>
              <b data-valor>{sinMarcas(valorDe(leer(estado, lectura)))}</b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Se parte de lo que hay, para poder cambiar solo una letra. Si la tira cambia por otro lado, se vuelve a partir de ella. */
function Escribe({ estado, actuar }: { readonly estado: EstadoDelVisor; readonly actuar: Actuar }) {
  const { como } = estado;
  const base = loQuePone(estado);
  const [borrador, escribir] = useState({ como, base, texto: base });
  const texto = borrador.como === como && borrador.base === base ? borrador.texto : base;
  const campo = useRef<HTMLInputElement>(null);
  const alGuardar = (evento: FormEvent) => {
    evento.preventDefault();
    const accion = guardar(texto, como);
    const reparo =
      accion === null
        ? 'Aquí va un número, como 80 o −1,5.'
        : motor.reducir(estado, accion).sucesos.find(({ tipo }) => tipo === 'rechazo')?.texto;
    if (accion !== null && reparo === undefined) {
      actuar(accion);
      return;
    }
    campo.current?.setCustomValidity(reparo ?? '');
    campo.current?.reportValidity();
  };
  return (
    <form className="visor-escribe" onSubmit={alGuardar}>
      <input
        ref={campo}
        type="text"
        aria-label={esTexto(como) ? 'Un texto, que se guarda en UTF-8' : `Un ${nombreDe(como)}`}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        value={texto}
        onChange={({ target }) => {
          target.setCustomValidity('');
          escribir({ como, base, texto: target.value });
        }}
      />
      <button type="submit" className="toque" disabled={texto === base}>
        Guárdalo
      </button>
      <span className="visor-cafe">
        {(['romper', 'arreglar'] as const).map((tipo) => (
          <button
            key={tipo}
            type="button"
            className="toque"
            aria-label={`${tipo === 'romper' ? 'Rómpelo' : 'Arréglalo'}: ${motor.describir({ tipo }, estado)}`}
            disabled={!cambiaLosBytes(estado, { tipo })}
            onClick={() => {
              actuar({ tipo });
            }}
          >
            {tipo === 'romper' ? 'Rómpelo' : 'Arréglalo'}
          </button>
        ))}
      </span>
    </form>
  );
}

function Vista({ estado, escena, paso, pieza, relacion, actuar }: Props) {
  // Ahí se comparan los dos órdenes con los mismos bytes: cambiar un lado dejaría la escena sin sentido.
  const seCompara = escena === losDosOrdenes.id;
  return (
    <Dibujo paso={paso}>
      <Tira estado={estado} pieza={pieza} actuar={actuar} />
      <Cede minimo={4}>
        <Lecturas estado={estado} pieza={pieza} relacion={relacion} actuar={actuar} conOrden={!seCompara} />
      </Cede>
      {actuar !== null && !seCompara && <Escribe estado={estado} actuar={actuar} />}
    </Dibujo>
  );
}

export default registrarVista(instrumento, { Vista });
