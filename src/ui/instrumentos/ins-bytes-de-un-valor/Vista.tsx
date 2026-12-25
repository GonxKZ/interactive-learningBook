/**
 * Dos objetos del mismo tipo, uno encima del otro y byte con byte. `memcmp` va por el medio, de izquierda a derecha, y deja en
 * cada pareja lo que ha salido. La pareja que mira se abre debajo, bit a bit, y ahí se cambian los bits. Al lado están las dos
 * respuestas: la de `==`, que pregunta por lo que valen, y la de `memcmp`, que solo ve bytes.
 */
import { useState } from 'react';
import type { MouseEvent } from 'react';
import {
  enHexadecimal,
  mesaDeLosBytes,
  NOMBRE_DE_TIPO,
  ordinal,
  resultadoDeMemcmp,
} from '#dominio/instrumentos/ins-bytes-de-un-valor/instrumento.ts';
import { igualesSegunElTipo, TIPOS } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import type { IdTipo, PapelDeUnBit } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import { sinMarcas } from '#ui/laboratorio/atributos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { parejaAbierta, parejas, rotulosDeLosBytes, tramosDelByte } from './comparacion.ts';

type Props = PropsDeVista<typeof mesaDeLosBytes>;
type Objeto = 'a' | 'b';

const { motor } = mesaDeLosBytes;
const LOS_TIPOS: readonly IdTipo[] = ['bool', 'unsigned-char', 'int', 'float', 'double', 'particula'];
const loQueDice = (estado: Props['estado'], pieza: string): string =>
  motor.examinar(estado, pieza)?.valor ?? '';

/** De la segunda columna en adelante: en la primera va el nombre del objeto. */
const enLasColumnas = (desde: number, cuantos: number): Medidas => ({
  gridColumn: `${desde + 2} / span ${cuantos}`,
});

/** Mientras la pregunta está sin contestar el mando está, aunque apagado: así nada se mueve al contestarla. */
function Declaracion({ estado, medio, actuar }: Pick<Props, 'estado' | 'medio' | 'actuar'>) {
  return (
    <p className="valor-declaracion">
      {medio === 'papel' ? (
        <code>{sinMarcas(NOMBRE_DE_TIPO[estado.tipo])}</code>
      ) : (
        <select
          aria-label="Con qué tipo se leen los bytes"
          value={estado.tipo}
          disabled={actuar === null}
          onChange={({ target }) => {
            const como = LOS_TIPOS.find((tipo) => tipo === target.value);
            if (como !== undefined) actuar?.({ tipo: 'leer-como', como });
          }}
        >
          {LOS_TIPOS.map((tipo) => (
            <option key={tipo} value={tipo}>
              {sinMarcas(NOMBRE_DE_TIPO[tipo])}
            </option>
          ))}
        </select>
      )}{' '}
      <code>a, b;</code>
    </p>
  );
}

const esTodoRelleno = (tipo: IdTipo, byte: number): boolean =>
  tramosDelByte(tipo, byte).every(({ papel }) => papel === 'relleno');

interface PropsDeObjeto extends Pick<Props, 'estado' | 'medio' | 'pieza'> {
  readonly objeto: Objeto;
  readonly abierta: number;
  readonly alAbrir: (byte: number) => void;
}

/** Lo que vale y sus bytes. Lo que hay detrás no es suyo: está ahí, pero el tipo no llega. */
function ElObjeto({ estado, medio, pieza, objeto, abierta, alAbrir }: PropsDeObjeto) {
  const { mide } = TIPOS[estado.tipo];
  return (
    <div className="valor-objeto" data-objeto={objeto} {...pieza(objeto)}>
      <p className="valor-vale">
        <code>{objeto}</code> vale <b data-valor>{sinMarcas(loQueDice(estado, objeto))}</b>
      </p>
      {objeto === 'a' &&
        rotulosDeLosBytes(estado.tipo).map(({ texto, desde, cuantos }) => (
          <small key={desde} aria-hidden="true" style={enLasColumnas(desde, cuantos)}>
            {texto}
          </small>
        ))}
      {estado[objeto].map((valor, byte) =>
        byte < mide ? (
          <span
            key={byte}
            className="valor-byte"
            style={enLasColumnas(byte, 1)}
            data-abierta={byte === abierta ? '' : undefined}
            data-relleno={esTodoRelleno(estado.tipo, byte) ? '' : undefined}
            {...pieza(`${objeto}/${byte}`)}
            onClick={
              medio === 'papel' || byte === abierta
                ? undefined
                : (evento: MouseEvent) => {
                    // La primera vez se abre su pareja. Ya abierta, el toque enseña su nota.
                    evento.preventDefault();
                    alAbrir(byte);
                  }
            }
          >
            <b data-valor>{enHexadecimal(valor)}</b>
          </span>
        ) : (
          <span key={byte} className="valor-byte" style={enLasColumnas(byte, 1)} data-fuera="">
            {enHexadecimal(valor)}
          </span>
        ),
      )}
    </div>
  );
}

function ElRepaso({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  return (
    <div className="valor-repaso">
      {parejas(estado).map(({ dice, seMira }, byte) => (
        <span key={byte} data-se-mira={seMira ? '' : undefined} style={enLasColumnas(byte, 1)}>
          {seMira && <i className="valor-sube" {...relacion('memcmp', `a/${byte}`)} />}
          {dice}
          {seMira && <i className="valor-baja" {...relacion('memcmp', `b/${byte}`)} />}
        </span>
      ))}
    </div>
  );
}

const PAPEL: Readonly<Record<PapelDeUnBit, string>> = {
  signo: 'signo',
  exponente: 'exponente',
  fraccion: 'fracción',
  valor: 'valor',
  relleno: 'relleno',
};

/** La pareja abierta. Tocar un bit lo cambia. */
function BitABit({
  estado,
  pieza,
  actuar,
  abierta,
}: Pick<Props, 'estado' | 'pieza' | 'actuar'> & { readonly abierta: number }) {
  const tramos = tramosDelByte(estado.tipo, abierta);
  const [deA, deB] = [estado.a[abierta] ?? 0, estado.b[abierta] ?? 0];
  return (
    <div className="valor-lupa">
      <svg viewBox="0 0 8 1" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M${abierta} 0L0 1H8L${abierta + 1} 0Z`} />
      </svg>
      {tramos.map(({ papel, cuantos }, cual) => (
        <span
          key={papel}
          className="valor-papel"
          style={enLasColumnas(
            tramos.slice(0, cual).reduce((suma, tramo) => suma + tramo.cuantos, 0),
            cuantos,
          )}
        >
          {papel === 'exponente' && cuantos < 3 ? 'exp.' : PAPEL[papel]}
        </span>
      ))}
      {(['a', 'b'] as const).map((objeto) => (
        <span key={objeto} className="valor-bits">
          <code>{objeto}</code>
          {[7, 6, 5, 4, 3, 2, 1, 0].map((bit) => {
            const valor = ((objeto === 'a' ? deA : deB) >> bit) & 1;
            return (
              <span
                key={bit}
                className="valor-bit"
                data-bit={valor}
                data-distinto={((deA ^ deB) >> bit) & 1 ? '' : undefined}
                {...pieza(`${objeto}/${abierta}/${bit}`)}
                onClick={
                  actuar === null
                    ? undefined
                    : (evento: MouseEvent) => {
                        evento.preventDefault();
                        actuar({ tipo: 'cambiar-bit', objeto, byte: abierta, bit });
                      }
                }
              >
                <b data-valor>{valor}</b>
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

const veredicto = (iguales: boolean | null): string =>
  iguales === null ? '' : iguales ? 'iguales' : 'distintos';

/** Las dos respuestas. La de `==` se tapa hasta que el lector contesta, porque es lo que se le pregunta. */
function Respuestas({ estado, medio, pieza, actuar }: Pick<Props, 'estado' | 'medio' | 'pieza' | 'actuar'>) {
  const porContestar = actuar === null && medio === 'pantalla';
  const { tipo, a, b } = estado;
  const deMemcmp = resultadoDeMemcmp(estado);
  return (
    <div className="valor-respuestas">
      <div className="valor-respuesta" {...pieza('igual')}>
        <span>
          <Marcado texto={motor.examinar(estado, 'igual')?.nombre ?? ''} />
        </span>
        <b data-valor>{porContestar ? '…' : loQueDice(estado, 'igual')}</b>
        <i>{porContestar ? '' : veredicto(igualesSegunElTipo(tipo, a, b))}</i>
      </div>
      <div className="valor-respuesta" {...pieza('memcmp')}>
        <span>
          <Marcado texto={motor.examinar(estado, 'memcmp')?.nombre ?? ''} />
        </span>
        <b data-valor>{loQueDice(estado, 'memcmp')}</b>
        <i>{veredicto(deMemcmp === null ? null : deMemcmp === 0)}</i>
      </div>
    </div>
  );
}

function Vista({ estado, sucesos, paso, medio, pieza, relacion, actuar }: Props) {
  const porOmision = parejaAbierta(estado, sucesos);
  // Vale para el paso en el que se elige: al seguir, manda otra vez la que mira `memcmp`.
  const [elegida, elegir] = useState<{ readonly paso: number; readonly byte: number } | null>(null);
  const { mide } = TIPOS[estado.tipo];
  const aMano = elegida !== null && elegida.paso === paso && elegida.byte < mide;
  const abierta = aMano ? elegida.byte : porOmision;
  const objeto = (cual: Objeto) => (
    <ElObjeto
      estado={estado}
      medio={medio}
      pieza={pieza}
      objeto={cual}
      abierta={abierta}
      alAbrir={(byte) => {
        elegir({ paso, byte });
      }}
    />
  );
  return (
    <Dibujo paso={paso} mira="[data-abierta]">
      <div className="valor">
        <Declaracion estado={estado} medio={medio} actuar={actuar} />
        <div className="valor-bytes">
          {objeto('a')}
          <ElRepaso estado={estado} relacion={relacion} />
          {objeto('b')}
          <BitABit estado={estado} pieza={pieza} actuar={actuar} abierta={abierta} />
          {/* Al pulsar Intro en un byte cambian los bits de debajo, y quien no los ve no se enteraría. */}
          <span className="valor-dicho" role="status">
            {aMano ? `Abierto el ${ordinal(abierta)} byte, bit a bit` : ''}
          </span>
        </div>
        <Respuestas estado={estado} medio={medio} pieza={pieza} actuar={actuar} />
      </div>
    </Dibujo>
  );
}

/** Los dos bytes de la pareja van a la vez a `memcmp`. */
const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'pareja'
      ? [
          { desde: `a/${suceso.byte}`, hacia: 'memcmp', que: enHexadecimal(suceso.a) },
          { desde: `b/${suceso.byte}`, hacia: 'memcmp', que: enHexadecimal(suceso.b) },
        ]
      : [],
  );

export default registrarVista(mesaDeLosBytes, {
  Vista,
  viajes,
  // Los bits solo se ven en la pareja que está abierta.
  guardadaEn: (id) => (/^[ab]\/\d\/\d$/u.test(id) ? id.slice(0, 3) : null),
});
