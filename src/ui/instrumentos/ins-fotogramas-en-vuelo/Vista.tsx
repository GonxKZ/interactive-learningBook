/**
 * Arriba, lo que hace cada máquina. Debajo, un carril por cada hueco de los que se permiten, con el fotograma que lo
 * ocupa: lo que se prepara, lo que espera y lo que se dibuja. Con un hueco de más, lo único que crece es la espera.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelVuelo } from '#dominio/instrumentos/ins-fotogramas-en-vuelo/instrumento.ts';
import { MAXIMO_EN_VUELO } from '#dominio/instrumentos/ins-fotogramas-en-vuelo/motor.ts';
import type { Estado, Fotograma } from '#dominio/instrumentos/ins-fotogramas-en-vuelo/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelVuelo>;
type Parte = 'prepara' | 'espera' | 'dibuja';

/** Un trozo de carril, si ya ha empezado. Acaba donde acabe o, si aún no ha acabado, ahora. */
function Trozo({
  desde,
  hasta,
  como,
  texto,
  estado,
}: {
  readonly desde: number;
  readonly hasta: number;
  readonly como: Parte;
  readonly texto?: number;
  readonly estado: Estado;
}) {
  const { ahora, fotogramas } = estado;
  if (ahora === null || desde > ahora || hasta === desde) return null;
  const final = fotogramas.at(-1)?.acaba ?? 1;
  const medidas: Medidas = { '--desde': desde / final, '--hasta': Math.min(hasta, ahora) / final };
  return (
    <i data-como={como} style={medidas}>
      {texto !== undefined && <b>{texto}</b>}
    </i>
  );
}

/** Lo que hace una máquina: solo la CPU prepara y solo la GPU dibuja. */
const DeUna = ({ estado, cual }: { readonly estado: Estado; readonly cual: 'cpu' | 'gpu' }) => (
  <>
    {estado.fotogramas.map(({ numero, empieza, listo, dibuja, acaba }) => (
      <Trozo
        key={numero}
        estado={estado}
        texto={numero}
        {...(cual === 'cpu'
          ? { desde: empieza, hasta: listo, como: 'prepara' }
          : { desde: dibuja, hasta: acaba, como: 'dibuja' })}
      />
    ))}
  </>
);

const Entero = ({ estado, uno }: { readonly estado: Estado; readonly uno: Fotograma }) => (
  <>
    <Trozo estado={estado} desde={uno.empieza} hasta={uno.listo} como="prepara" texto={uno.numero} />
    <Trozo estado={estado} desde={uno.listo} hasta={uno.dibuja} como="espera" />
    <Trozo estado={estado} desde={uno.dibuja} hasta={uno.acaba} como="dibuja" texto={uno.numero} />
  </>
);

/** El nombre y el valor más largos de las tres cuentas. */
const LETRAS = 26;

function Vista({ estado, paso, pieza }: Props) {
  const { configuracion, fotogramas, ahora } = estado;
  const final = fotogramas.at(-1)?.acaba ?? 1;
  const deAhora: Medidas = { '--desde': (ahora ?? 0) / final };
  const cuentas = (['ritmo', 'tarda', 'parada'] as const).map((id: IdPieza) => {
    const ficha = mesaDelVuelo.motor.examinar(estado, id);
    return { id, nombre: ficha?.nombre ?? '', valor: ficha?.valor ?? '' };
  });
  return (
    <Dibujo paso={paso}>
      <div className="en-vuelo">
        {(['cpu', 'gpu'] as const).map((cual) => (
          <div key={cual} className="en-vuelo-carril" {...pieza(cual)}>
            <span>{cual.toUpperCase()}</span>
            <div>
              <DeUna estado={estado} cual={cual} />
            </div>
          </div>
        ))}
        <div className="en-vuelo-huecos" {...pieza('vuelo')}>
          <p>En vuelo</p>
          {Array.from({ length: MAXIMO_EN_VUELO }, (_, hueco) => (
            <div
              key={hueco}
              className="en-vuelo-carril"
              data-cerrado={hueco >= configuracion.enVuelo ? '' : undefined}
            >
              <span>{hueco + 1}</span>
              <div>
                {fotogramas
                  .filter(({ numero }) => (numero - 1) % configuracion.enVuelo === hueco)
                  .map((uno) => (
                    <Entero key={uno.numero} estado={estado} uno={uno} />
                  ))}
              </div>
            </div>
          ))}
        </div>
        <p className="en-vuelo-ahora" style={deAhora}>
          <b>{ahora ?? 0} ms</b>
        </p>
      </div>
      <Valores valores={cuentas} letras={LETRAS} pieza={pieza} />
    </Dibujo>
  );
}

export default registrarVista(mesaDelVuelo, { Vista, ajustes, ajustables });
