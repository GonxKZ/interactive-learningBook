/**
 * El montón, de nueve en nueve: los bloques de un fotograma llenan dos filas. Cada uno lleva escrito el número de su
 * etiqueta, y cada fotograma tiene su trama. El que está casi vacío es el último que pidió su hilo.
 */
import { mesaDelMonton } from '#dominio/instrumentos/ins-monton-etiquetado/instrumento.ts';
import { idDe } from '#dominio/instrumentos/ins-monton-etiquetado/relato.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelMonton>;

/** Con cuatro en vuelo hay cuatro tramas a la vez, y ninguna se repite. */
const TRAMAS = 4;
/** El nombre y el valor más largos de las cuatro cuentas. */
const LETRAS = 33;

function Vista({ estado, paso, pieza }: Props) {
  const { bloques, pisado, liberado } = estado;
  /** El que ya tiene otro. Se señala hasta que la GPU acaba con el fotograma al que se lo han quitado. */
  const quitado = pisado !== null && liberado <= pisado.era ? pisado : null;
  const cuentas = (['vuelo', 'ocupados', 'cerrojo', 'gpu'] as const).map((id) => {
    const ficha = mesaDelMonton.motor.examinar(estado, id);
    return { id, nombre: ficha?.nombre ?? '', valor: ficha?.valor ?? '' };
  });
  return (
    <Dibujo paso={paso}>
      <div className="monton">
        {bloques.map((bloque, cual) => (
          <span
            key={cual}
            className="monton-bloque"
            data-rayado={bloque === null ? 'libre' : bloque.etiqueta % TRAMAS}
            data-a-medias={bloque?.aMedias === true ? '' : undefined}
            data-mal={
              (quitado?.bloque === cual && bloque?.loUsa === quitado.es) ||
              (bloque !== null && bloque.etiqueta !== bloque.loUsa)
                ? ''
                : undefined
            }
            {...pieza(idDe(cual))}
          >
            {bloque !== null && <b data-valor>{bloque.etiqueta}</b>}
          </span>
        ))}
      </div>
      <Valores valores={cuentas} letras={LETRAS} pieza={pieza} />
    </Dibujo>
  );
}

export default registrarVista(mesaDelMonton, { Vista, ajustes, ajustables });
