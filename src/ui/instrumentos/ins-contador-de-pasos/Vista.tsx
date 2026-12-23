/**
 * Una fila por cada tamaño probado. Los cuadros dicen cuántas veces más trabajo ha dado que la de encima, y la
 * barra, cuánto es de verdad: mide lo mismo a los dos lados cuando se comparan dos algoritmos.
 */
import { useRef } from 'react';
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelContador } from '#dominio/instrumentos/ins-contador-de-pasos/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-contador-de-pasos/motor.ts';
import { cifra, queCuenta } from '#dominio/instrumentos/ins-contador-de-pasos/relato.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { acciones, filasDe, listaDeMuestra } from './geometria.ts';
import type { FilaDibujada } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelContador>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  (mesaDelContador.motor.examinar(estado, id)?.valor ?? '').replaceAll('`', '');

function Entrada({ estado, pieza }: DeEstado) {
  const lista = listaDeMuestra(estado.configuracion);
  return (
    <div className="pasos-entrada" {...pieza('entrada')}>
      {lista !== null && (
        <span className="pasos-lista" aria-hidden>
          {lista.map((alto, lugar) => (
            <i key={lugar} style={medidas({ '--alto': alto })} />
          ))}
        </span>
      )}
      <span>{valorDe(estado, 'entrada')}</span>
    </div>
  );
}

function Fila({
  fila: { id, n, pasos, parte, salto },
  pieza,
}: Pick<Props, 'pieza'> & { readonly fila: FilaDibujada }) {
  return (
    <div
      className="pasos-fila"
      style={medidas({ '--parte': parte, '--veces': salto?.veces ?? 0 })}
      {...pieza(id)}
    >
      <b>{cifra(n)}</b>
      <span data-valor>{cifra(pasos)}</span>
      <span className="pasos-cuadros" aria-hidden />
      <span>{salto === null ? null : `× ${salto.escrito}`}</span>
      <span className="pasos-barra" aria-hidden />
    </div>
  );
}

/** Con más filas de las que caben se ven las últimas. Mueve su ventana, y la página no. */
function useLasUltimas(cuantas: number) {
  const ventana = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    if (caja !== null) caja.scrollTop = caja.scrollHeight;
  }, [cuantas]);
  return ventana;
}

function Tabla({ estado, pieza, escena }: DeEstado & Pick<Props, 'escena'>) {
  const filas = filasDe(estado, escena);
  const ventana = useLasUltimas(filas.length);
  return (
    <div className="pasos-tabla" {...pieza('tabla')}>
      <p className="pasos-cabeza">
        <b>n</b>
        <span>{queCuenta(estado.configuracion.algoritmo)}</span>
        <span>frente a la de encima</span>
      </p>
      <div className="pasos-filas banco__desliza" ref={ventana}>
        {filas.map((fila) => (
          <Fila key={fila.id} fila={fila} pieza={pieza} />
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, pieza, escena, medio }: Props) {
  return (
    <div className="pasos" data-medio={medio}>
      <div className="pasos-arriba">
        <p className="pasos-algoritmo" {...pieza('algoritmo')}>
          {valorDe(estado, 'algoritmo')}
        </p>
        <Entrada estado={estado} pieza={pieza} />
      </div>
      <Tabla estado={estado} pieza={pieza} escena={escena} />
    </div>
  );
}

export default registrarVista(mesaDelContador, { Vista, viajes, acciones });
