/** Un mando de dos posiciones: arriba vale 1 y abajo, 0. En papel es solo tinta. */
import type { Bit } from '#dominio/circuitos/con-memoria.ts';
import type { Medidas } from '../formas/comun.ts';
import { MANDO } from './geometria.ts';
import type { MandoPuesto } from './geometria.ts';

/** Cómo se nombra dentro de una frase. */
const EN_FRASE: Readonly<Record<string, string>> = { permiso: 'el permiso', reloj: 'el reloj' };

interface Props {
  readonly mando: MandoPuesto;
  readonly bit: Bit;
  /** Lo que valía un paso antes, para verlo moverse. */
  readonly era: Bit;
  readonly enPapel: boolean;
  /** `null` si ahora no se puede tocar. */
  readonly poner: ((valor: Bit) => void) | null;
}

export function Mando({ mando: { id, nombre, en }, bit, era, enPapel, poner }: Props) {
  const medidas: Medidas = {
    '--x': en[0] - MANDO.ancho / 2,
    '--y': en[1] - MANDO.alto / 2,
    '--mide': MANDO.ancho,
    '--mide-alto': MANDO.alto,
    '--era': era,
    '--es': bit,
    '--desde': 0,
    '--dura': 0.6,
  };
  const dibujo = (
    <span className="biestable__pomo" data-lleno={bit === 1 ? '' : undefined}>
      {bit}
    </span>
  );
  if (enPapel)
    return (
      <div className="biestable__mando" style={medidas}>
        {dibujo}
      </div>
    );
  const otro: Bit = bit === 1 ? 0 : 1;
  return (
    <button
      type="button"
      className="biestable__mando"
      style={medidas}
      aria-label={`Poner ${EN_FRASE[id] ?? nombre} a ${otro}. Ahora vale ${bit}.`}
      disabled={poner === null}
      onClick={() => {
        poner?.(otro);
      }}
    >
      {dibujo}
    </button>
  );
}
