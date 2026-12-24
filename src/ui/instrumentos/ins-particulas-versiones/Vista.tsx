import type { CSSProperties } from 'react';
import { mesaDeLasVersiones } from '#dominio/instrumentos/ins-particulas-versiones/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { Carriles } from './Carriles.tsx';
import { Reparto } from './Reparto.tsx';
import { viajesDe } from './viajes.ts';

type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

function Vista({ estado, pieza, paso, medio, escena }: PropsDeVista<typeof mesaDeLasVersiones>) {
  const estePaso: Medidas = { '--este-paso': paso };
  return (
    <div
      className="versiones"
      data-medio={medio}
      data-dos={escena === 'dos-hilos' ? '' : undefined}
      style={estePaso}
    >
      {estado.que === 'repartir' ? (
        <Reparto estado={estado} pieza={pieza} />
      ) : (
        <Carriles estado={estado} pieza={pieza} />
      )}
    </div>
  );
}

export default registrarVista(mesaDeLasVersiones, { Vista, ajustes, viajes: viajesDe });
