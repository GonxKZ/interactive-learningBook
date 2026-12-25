import type { CSSProperties } from 'react';
import { mesaDelTruco } from '#dominio/instrumentos/ins-truco-de-bits/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { BYTES, renglonesDe } from './geometria.ts';
import type { Copia, Renglon } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelTruco>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;
const medidas = (suyas: Medidas): Medidas => suyas;

/** Los unos que se corren a la derecha. Cuando llegan a su sitio se quitan, porque debajo ya está el bit. */
function Copias({ copias }: { readonly copias: readonly Copia[] }) {
  return (
    <span className="truco-copias" aria-hidden>
      {copias.map(({ bit, desde, hasta }) => (
        <i
          key={bit}
          style={medidas({
            '--bits': desde.bits,
            '--huecos': desde.huecos,
            '--mas-bits': hasta.bits - desde.bits,
            '--mas-huecos': hasta.huecos - desde.huecos,
          })}
        >
          1
        </i>
      ))}
    </span>
  );
}

function Bits({ renglon, pieza }: { readonly renglon: Renglon } & Pick<Props, 'pieza'>) {
  const { escrito, copias } = renglon;
  if (escrito === null)
    return (
      <span className="truco-bits" data-falta="" aria-hidden>
        {BYTES.map((cual) => (
          <span key={cual} className="truco-byte">
            {Array.from({ length: 8 }, (_, bit) => (
              <i key={bit}>·</i>
            ))}
          </span>
        ))}
      </span>
    );
  return (
    <span className="truco-bits">
      {escrito.octetos.map(({ cual, id, bits, pide }) => (
        <span key={cual} className="truco-byte" data-pide={pide ? '' : undefined} {...pieza(id)}>
          {bits.map(({ bit, uno, cambia }) => (
            <i key={bit} data-uno={uno ? '' : undefined} data-cambia={cambia ? '' : undefined}>
              {uno ? 1 : 0}
            </i>
          ))}
        </span>
      ))}
      {copias.length > 0 && <Copias copias={copias} />}
    </span>
  );
}

function Vista({ estado, pieza, paso, medio }: Props) {
  const renglones = renglonesDe(estado);
  const respuesta = mesaDelTruco.motor.examinar(estado, 'respuesta');
  return (
    <div
      className="truco"
      data-medio={medio}
      style={medidas({ '--este-paso': paso, '--renglones': renglones.length })}
    >
      <p className="truco-cabeza" aria-hidden>
        <span className="truco-bits">
          {BYTES.map((cual) => (
            <span key={cual}>{cual === 3 ? 'byte 3' : cual}</span>
          ))}
        </span>
      </p>
      {renglones.map((renglon) => {
        const { lugar, id, formula, escrito } = renglon;
        return (
          <div
            key={id}
            className="truco-renglon"
            data-ahora={lugar > 0 && lugar === estado.renglones.length ? '' : undefined}
            data-falta={escrito === null ? '' : undefined}
            {...(escrito === null ? {} : pieza(id))}
          >
            <code className="truco-formula">{formula}</code>
            <Bits renglon={renglon} pieza={pieza} />
            <code className="truco-hexadecimal">{escrito?.hexadecimal ?? ''}</code>
          </div>
        );
      })}
      <p className="truco-respuesta" {...pieza('respuesta')}>
        <span>Lo que sale</span>
        <b data-valor>{respuesta?.valor}</b>
      </p>
    </div>
  );
}

export default registrarVista(mesaDelTruco, { Vista, ajustes });
