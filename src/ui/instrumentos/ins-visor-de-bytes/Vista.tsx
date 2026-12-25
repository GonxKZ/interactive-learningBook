/**
 * La tira de memoria, con la lectura que está puesta encima, como un marco sobre los bytes que usa: cada letra es tan ancha
 * como los suyos, y en un entero cada byte dice por cuánto se multiplica. Debajo están las ocho lecturas a la vez, y un hilo
 * baja de la tira a la que está puesta. Al tocar otra, el marco se pone como ella; al tocar la puesta, se abre su nota. Lo
 * que se escribe a mano se guarda en la tira.
 */
import { useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { casillas } from '#dominio/instrumentos/ins-visor-de-bytes/casillas.ts';
import type { Casilla } from '#dominio/instrumentos/ins-visor-de-bytes/casillas.ts';
import { guardar, loQuePone } from '#dominio/instrumentos/ins-visor-de-bytes/escrito.ts';
import { LARGO, LECTURAS } from '#dominio/instrumentos/ins-visor-de-bytes/estado.ts';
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

/** Lo que va encima del byte. Una letra de dos bytes está en el primero, y una raya la lleva hasta el segundo. */
const escritoEncima = ({ clase, dice }: Casilla): string => {
  if (clase === 'fin') return 'fin';
  return clase === 'error' ? '?' : dice;
};

function Tira({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const { bytes, cursor } = estado;
  return (
    <div className="visor-tira" {...pieza('tira')}>
      {casillas(estado).map((casilla, lugar) => {
        const byte = bytes[lugar] ?? 0;
        return (
          <div key={lugar} className="visor-lugar" data-cursor={lugar === cursor ? '' : undefined}>
            <span
              className="visor-byte"
              data-clase={casilla.clase ?? undefined}
              data-empieza={casilla.empieza ? '' : undefined}
              data-acaba={casilla.acaba ? '' : undefined}
              data-nuevo={anterior !== null && anterior.bytes[lugar] !== byte ? '' : undefined}
              {...pieza(`tira/byte-${lugar}`)}
            >
              <i
                data-codigo={casilla.dice.startsWith('‹') ? '' : undefined}
                data-sigue={casilla.clase === 'letra' && !casilla.empieza ? '' : undefined}
              >
                {escritoEncima(casilla)}
              </i>
              <b data-valor>{enHexadecimal(byte)}</b>
            </span>
            <small>{lugar}</small>
          </div>
        );
      })}
    </div>
  );
}

function Lecturas({
  estado,
  pieza,
  relacion,
  actuar,
}: Pick<Props, 'estado' | 'pieza' | 'relacion' | 'actuar'>) {
  const { como, cursor, orden } = estado;
  return (
    <div className="visor-lecturas" {...pieza('lecturas')}>
      <span
        className="visor-hilo"
        aria-hidden="true"
        style={{ gridRow: `1 / span ${LECTURAS.indexOf(como) + 2}` }}
        {...relacion('tira', 'lecturas')}
      />
      <p className="visor-desde">
        Desde el byte {cursor}, en {orden}-endian
      </p>
      {LECTURAS.map((lectura) => (
        <span
          key={lectura}
          className="visor-lectura"
          data-actual={lectura === como ? '' : undefined}
          {...pieza(`lecturas/${lectura}`)}
          onClick={
            actuar === null || lectura === como
              ? undefined
              : (evento: MouseEvent) => {
                  // La primera vez se pone. Ya puesta, el toque abre su nota.
                  evento.preventDefault();
                  actuar({ tipo: 'leer-como', como: lectura });
                }
          }
        >
          <span>{TIPO[lectura]}</span>
          <i aria-hidden="true" />
          <b data-valor>{sinMarcas(valorDe(leer(estado, lectura)))}</b>
        </span>
      ))}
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
  const alGuardar = () => {
    const accion = guardar(texto, como);
    const reparo =
      accion === null
        ? `Aquí va un número, como ${como === 'f32' || como === 'f64' ? '−1,5' : '80'}.`
        : motor.reducir(estado, accion).sucesos.find(({ tipo }) => tipo === 'rechazo')?.texto;
    if (accion !== null && reparo === undefined) {
      actuar(accion);
      return;
    }
    campo.current?.setCustomValidity(reparo ?? '');
    campo.current?.reportValidity();
  };
  return (
    <form
      className="visor-escribe"
      onSubmit={(evento) => {
        evento.preventDefault();
        alGuardar();
      }}
    >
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
    </form>
  );
}

interface PropsDeMando {
  readonly estado: EstadoDelVisor;
  readonly actuar: Actuar;
  readonly accion: AccionDelVisor;
  readonly rotulo: string;
  readonly seOfrece?: boolean;
}

/** El rótulo es corto. Lo que hace va entero en su nombre, para quien no ve el dibujo. */
function Mando({ estado, actuar, accion, rotulo, seOfrece = true }: PropsDeMando) {
  const loQueHace = motor.describir(accion, estado);
  return (
    <button
      type="button"
      className="toque"
      aria-label={loQueHace === rotulo ? undefined : `${rotulo}. ${loQueHace}`}
      disabled={!seOfrece}
      onClick={() => {
        actuar(accion);
      }}
    >
      {rotulo}
    </button>
  );
}

function Mandos(suyo: { readonly estado: EstadoDelVisor; readonly actuar: Actuar }) {
  const { estado } = suyo;
  const { cursor, orden } = estado;
  const [romper, arreglar] = [{ tipo: 'romper' }, { tipo: 'arreglar' }] as const;
  const otro = orden === 'little' ? 'big' : 'little';
  return (
    <div className="visor-mandos">
      <Escribe {...suyo} />
      <span>
        <Mando {...suyo} accion={romper} rotulo="Rómpelo" seOfrece={cambiaLosBytes(estado, romper)} />
        <Mando {...suyo} accion={arreglar} rotulo="Arréglalo" seOfrece={cambiaLosBytes(estado, arreglar)} />
      </span>
      <span>
        <Mando {...suyo} accion={{ tipo: 'ir-a', lugar: cursor - 1 }} rotulo="←" seOfrece={cursor > 0} />
        un byte
        <Mando
          {...suyo}
          accion={{ tipo: 'ir-a', lugar: cursor + 1 }}
          rotulo="→"
          seOfrece={cursor < LARGO - 1}
        />
      </span>
      <Mando {...suyo} accion={{ tipo: 'ordenar', orden: otro }} rotulo={`Lee en ${otro}-endian`} />
    </div>
  );
}

function Vista({ estado, anterior, escena, paso, pieza, relacion, actuar }: Props) {
  // Ahí se comparan los dos órdenes con los mismos bytes: cambiar un lado dejaría la escena sin sentido.
  const seCompara = escena === losDosOrdenes.id;
  return (
    <Dibujo paso={paso}>
      <Tira estado={estado} anterior={anterior} pieza={pieza} />
      <Cede minimo={4}>
        <div className="visor-cuerpo">
          <Lecturas estado={estado} pieza={pieza} relacion={relacion} actuar={actuar} />
          {actuar !== null && !seCompara && <Mandos estado={estado} actuar={actuar} />}
        </div>
      </Cede>
    </Dibujo>
  );
}

export default registrarVista(instrumento, { Vista });
