/**
 * Un número y sus bits, con la cuenta dibujada encima de los bits que da o que usa.
 *
 * Al dividir entre dos, el número se reparte en dos montones iguales. Lo que sobra es el bit de su columna, y uno de los
 * montones pasa a la de la izquierda. Al sumar pesos, cada bit que está a 1 es un escalón tan alto como lo que pesa. Con
 * signo, el primero no sube: cava un hoyo, y los demás lo van rellenando. Al juntar los bits de cuatro en cuatro, cada
 * grupo es una tarjeta con su suma y su cifra.
 */
import type { MouseEvent } from 'react';
import { pesoDe } from '#dominio/instrumentos/ins-cambio-de-base/cuenta.ts';
import type { EstadoDeBase, Fila } from '#dominio/instrumentos/ins-cambio-de-base/estado.ts';
import { instrumento } from '#dominio/instrumentos/ins-cambio-de-base/instrumento.ts';
import {
  bitDe,
  casos,
  cifraHexadecimal,
  enDecimal,
  enHexadecimal,
  leer,
} from '#dominio/instrumentos/ins-cambio-de-base/representacion.ts';
import type { Marca, Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof instrumento>;
type Tocable = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Los lugares, del que más pesa al que menos, que es como se escriben. */
const lugaresDe = (cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, lugar) => cuantos - 1 - lugar);

const pasoDe = ({ filas }: EstadoDeBase, lugar: number): Fila | undefined =>
  filas.find((fila) => fila.lugar === lugar);

/* Los bits ----------------------------------------------------------------------------------------- */

interface PropsDeBit extends Tocable {
  readonly lugar: number;
  /** Lo que lleva escrito debajo. */
  readonly debajo?: string;
  readonly cambiar?: ((lugar: number) => void) | null;
}

/** Cómo está un bit: el del último paso, los que ya han salido y, si se sacan dividiendo, los que faltan. */
function marcaDelBit(estado: EstadoDeBase, lugar: number): Marca | undefined {
  const { filas, metodo, patron } = estado;
  if (metodo === 'grupos') return Math.floor(lugar / 4) === filas.at(-1)?.lugar ? 'usada' : undefined;
  if (filas.at(-1)?.lugar === lugar) return 'activa';
  const visto = pasoDe(estado, lugar) !== undefined;
  if (metodo === 'pesos') return visto ? (bitDe(patron, lugar) === 1 ? 'usada' : 'apagada') : undefined;
  if (visto) return 'usada';
  return filas.at(-1)?.queda === 0 ? 'apagada' : 'vacia';
}

function UnBit({ estado, lugar, debajo, cambiar = null, pieza }: PropsDeBit) {
  const marca = marcaDelBit(estado, lugar);
  const alTocar = (evento: MouseEvent<HTMLElement>): void => {
    if (cambiar === null) return;
    // Cambia el bit, y con eso basta: que no se abra además su nota.
    evento.preventDefault();
    cambiar(lugar);
  };
  return (
    <span className="base-bit" {...pieza(`patron/bit-${lugar}`)} onClick={alTocar}>
      <b className="formas-caja" data-marca={marca}>
        {marca === 'vacia' ? '\u00a0' : bitDe(estado.patron, lugar)}
      </b>
      {debajo !== undefined && <small>{debajo}</small>}
    </span>
  );
}

/* Lo que se saca dividiendo ------------------------------------------------------------------------- */

interface SinContestar {
  /** Si está puesta la pregunta de por qué lado empiezan a salir las cifras, y no se ha contestado. */
  readonly porContestar: boolean;
}

/** Los dos montones de cada división, encima del bit que sobra. El de la izquierda es el que se vuelve a partir. */
function Montones({ estado, porContestar, pieza }: Tocable & SinContestar) {
  if (porContestar && estado.filas.length === 0) {
    const medidas: Medidas = { '--nivel': 1 };
    return (
      <span className="base-llega" data-entera="" style={medidas}>
        <b>{enDecimal(estado.patron)}</b>
        <i data-abierto="" />
      </span>
    );
  }
  // El más alto de todos es el primero, y con él se mide lo demás.
  const mayor = Math.max(1, Math.floor(estado.patron / 2));
  const nivelDe = (numero: number): number => Math.min(1, numero / mayor);
  const porPartir = estado.filas.at(-1)?.queda ?? estado.patron;
  return lugaresDe(estado.anchura).map((lugar) => {
    const paso = pasoDe(estado, lugar);
    if (paso === undefined) {
      // El que toca partir ahora ya está en su columna.
      const toca = lugar === estado.filas.length && (porPartir > 0 || lugar === 0);
      const medidas: Medidas = { '--nivel': nivelDe(porPartir) };
      return (
        <span
          key={lugar}
          className="base-llega"
          data-nueva={si(toca && estado.filas.length === 0)}
          style={medidas}
        >
          {toca && (
            <>
              <b>{enDecimal(porPartir)}</b>
              {/* El primero no cabe a la escala de los demás, y se deja abierto por arriba. */}
              <i data-abierto={si(lugar === 0)} />
            </>
          )}
        </span>
      );
    }
    const { entra, cifra, queda } = paso;
    const medidas: Medidas = { '--nivel': nivelDe(entra), '--queda': queda / mayor };
    return (
      <span
        key={lugar}
        className="base-division"
        data-nueva={si(lugar === estado.filas.length - 1)}
        style={medidas}
        {...pieza(`cuenta/paso-${lugar}`)}
      >
        <b data-valor>{enDecimal(entra)}</b>
        <i data-sigue={si(queda > 0)} />
        <i />
        <i className="base-sobra" data-sobra={si(cifra === 1)} />
      </span>
    );
  });
}

/* Lo que pesa cada uno ------------------------------------------------------------------------------ */

/** Un escalón por bit. El suelo es el 0, y con signo está a media altura, porque el primero baja. */
function Escalones({ estado, pieza }: Tocable) {
  const { anchura, conSigno, filas } = estado;
  const alto = casos(anchura);
  const minimo = conSigno ? -alto / 2 : 0;
  const altura = (numero: number): number => (numero - minimo) / alto;
  return lugaresDe(anchura).map((lugar, orden) => {
    const paso = filas[orden];
    if (paso === undefined) return <span key={lugar} />;
    const { entra, queda } = paso;
    const [desde, sube] = [altura(Math.min(entra, queda)), Math.abs(queda - entra) / alto];
    // En el hoyo el número va por debajo de su raya: por encima, cerca del suelo, lo taparía la del 0. En un escalón
    // alto cabe dentro. En los demás, debajo del escalón.
    const hundido = queda < 0 && altura(queda) > 0 ? (sube < 0.25 ? 'debajo' : 'dentro') : undefined;
    const medidas: Medidas = {
      '--desde': desde,
      '--sube': sube,
      '--nivel': hundido === 'debajo' ? desde : altura(queda),
    };
    return (
      <span
        key={lugar}
        className="base-escalon"
        data-nueva={si(orden === filas.length - 1)}
        data-baja={si(queda < entra)}
        data-hundido={hundido}
        style={medidas}
        {...pieza(`cuenta/paso-${orden}`)}
      >
        <i data-pesa={si(queda !== entra)} />
        <b data-valor>{enDecimal(queda)}</b>
      </span>
    );
  });
}

/** La cuenta encima de los bits, cada paso en la columna del suyo. */
function EnColumnas({ estado, porContestar, pieza }: Tocable & SinContestar) {
  const { anchura, metodo, conSigno } = estado;
  const medidas: Medidas = { '--bits': anchura, '--suelo': metodo === 'pesos' && conSigno ? 0.5 : 0 };
  return (
    <>
      <div className="base-columnas base-grafica" data-metodo={metodo} style={medidas}>
        {metodo === 'restos' ? (
          <Montones estado={estado} porContestar={porContestar} pieza={pieza} />
        ) : (
          <>
            <small aria-hidden="true">0</small>
            <Escalones estado={estado} pieza={pieza} />
          </>
        )}
      </div>
      <span className="base-columnas" data-metodo={metodo} style={medidas} {...pieza('patron')}>
        {lugaresDe(anchura).map((lugar) => (
          <UnBit
            key={lugar}
            estado={estado}
            lugar={lugar}
            debajo={metodo === 'pesos' ? enDecimal(pesoDe(estado, lugar)) : String(lugar)}
            pieza={pieza}
          />
        ))}
      </span>
    </>
  );
}

/* De cuatro en cuatro ------------------------------------------------------------------------------- */

/** Lo que pesan los bits que están a 1 en su grupo: «8+2+1 = 11». */
function sumaDe(cifra: number): string {
  const pesos = [8, 4, 2, 1].filter((peso) => Math.floor(cifra / peso) % 2 === 1);
  return pesos.length > 1 ? `${pesos.join('+')} = ${cifra}` : String(cifra);
}

function EnGrupos({ estado, pieza, actuar }: Tocable & Pick<Props, 'actuar'>) {
  const { anchura, patron, filas } = estado;
  const cambiarBit =
    actuar === null
      ? null
      : (lugar: number): void => {
          actuar({ tipo: 'cambiar-bit', lugar });
        };
  return (
    <div className="base-grupos">
      {lugaresDe(anchura / 4).map((grupo) => {
        const paso = pasoDe(estado, grupo);
        const peso = 16 ** grupo;
        const cifra = Math.floor(patron / peso) % 16;
        const alTocar = (evento: MouseEvent<HTMLElement>): void => {
          if (actuar === null) return;
          evento.preventDefault();
          // La que viene detrás, y de la f se vuelve al 0.
          actuar({ tipo: 'escribir', numero: patron + (((cifra + 1) % 16) - cifra) * peso });
        };
        return (
          <div key={grupo} className="base-grupo" data-nueva={si(filas.at(-1)?.lugar === grupo)}>
            <span className="base-cuatro">
              {lugaresDe(4).map((lugar) => (
                <UnBit
                  key={lugar}
                  estado={estado}
                  lugar={grupo * 4 + lugar}
                  cambiar={cambiarBit}
                  pieza={pieza}
                />
              ))}
            </span>
            {paso === undefined ? (
              <span />
            ) : (
              <span className="base-suma" {...pieza(`cuenta/paso-${grupo}`)}>
                {sumaDe(paso.cifra)}
              </span>
            )}
            <span className="base-cifra" {...pieza(`hexadecimal/cifra-${grupo}`)} onClick={alTocar}>
              <b
                className="formas-caja"
                data-marca={paso === undefined ? 'apagada' : filas.at(-1) === paso ? 'activa' : 'usada'}
                data-valor
              >
                {cifraHexadecimal(cifra)}
              </b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* Al pie, el mismo número de las otras maneras ------------------------------------------------------- */

function Escrituras({ estado, pieza }: Tocable) {
  const { patron, anchura, conSigno, metodo } = estado;
  const lectura = (cual: boolean, texto: string) => (
    <span data-vale={si(cual === conSigno)} {...pieza(`lecturas/${cual ? 'con' : 'sin'}-signo`)}>
      {texto} <b data-valor>{enDecimal(leer(patron, anchura, cual))}</b>
    </span>
  );
  return (
    <div className="base-pie">
      <p {...pieza('lecturas')}>
        {lectura(false, 'sin signo')} {lectura(true, 'con signo')}
      </p>
      {metodo === 'grupos' ? (
        <p {...pieza('hexadecimal')}>
          <b data-valor>{enHexadecimal(patron, anchura)}</b>
        </p>
      ) : (
        <p {...pieza('hexadecimal')}>
          <span>0x</span>
          {lugaresDe(anchura / 4).map((lugar) => (
            <b key={lugar} {...pieza(`hexadecimal/cifra-${lugar}`)}>
              {cifraHexadecimal(Math.floor(patron / 16 ** lugar) % 16)}
            </b>
          ))}
        </p>
      )}
    </div>
  );
}

function Vista({ estado, paso, medio, pieza, actuar }: Props) {
  const { metodo, anchura } = estado;
  const medidas: Medidas = {
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  const porDondeVa = instrumento.motor.examinar(estado, 'cuenta')?.valor ?? '';
  return (
    <Dibujo paso={paso} mira="[data-nueva]">
      <div className="base" style={medidas}>
        <div className="base-cabeza">
          <p {...pieza('cuenta')}>
            <b data-valor>{porDondeVa}</b>
          </p>
          {metodo === 'grupos' && <p {...pieza('patron')}>Los {anchura} bits</p>}
        </div>
        {metodo === 'grupos' ? (
          <EnGrupos estado={estado} pieza={pieza} actuar={actuar} />
        ) : (
          <EnColumnas estado={estado} porContestar={actuar === null && medio === 'pantalla'} pieza={pieza} />
        )}
        <Escrituras estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(instrumento, {
  Vista,
  ajustes,
  ajustables: ['por-restos', 'de-cuatro-en-cuatro', 'el-mismo-byte'],
});
