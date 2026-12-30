import type { CSSProperties } from 'react';
import { LINEA, LINEAS } from '#dominio/instrumentos/ins-lineas-por-disposicion/disposicion.ts';
import { cuentaDe } from '#dominio/instrumentos/ins-lineas-por-disposicion/estado.ts';
import { mesaDeLasDisposiciones } from '#dominio/instrumentos/ins-lineas-por-disposicion/instrumento.ts';
import { COMO, QUE } from '#dominio/instrumentos/ins-lineas-por-disposicion/narracion.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { laDeAhora, lineasDibujadas, porCiento } from './geometria.ts';
import type { LineaDibujada } from './geometria.ts';
import { viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeLasDisposiciones>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

function Linea({ linea, pieza }: { readonly linea: LineaDibujada } & Pick<Props, 'pieza'>) {
  const { id, traida, nueva, numeros } = linea;
  return (
    <span className="lpd-linea" data-traida={si(traida)} data-nueva={si(nueva)} {...pieza(id)}>
      {numeros.map((numero, cual) => (
        <i
          key={cual}
          data-de-mover={si(numero.deMover)}
          data-usado={si(numero.usado)}
          data-ahora={si(numero.ahora)}
        />
      ))}
    </span>
  );
}

function Cuenta({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { lineas, traidos, usados } = cuentaDe(estado);
  const parte = porCiento(usados, traidos);
  return (
    <div className="lpd-cuenta" {...pieza('cuenta')}>
      <span className="lpd-barra" aria-hidden="true">
        <i style={conVariables({ '--parte': traidos / (LINEAS * LINEA) })} />
        <i data-usados="" style={conVariables({ '--parte': usados / (LINEAS * LINEA) })} />
      </span>
      <span>
        <b data-valor>{lineas}</b>
        {lineas === 1 ? ' línea' : ' líneas'}
      </span>
      <span>
        <b>{numeroEscrito(usados)}</b>
        {` de ${numeroEscrito(traidos)} bytes`}
      </span>
      <span>
        <b>{parte === null ? '0 %' : `${parte} %`}</b> usado
      </span>
      <span>
        <b>{estado.accesos}</b> accesos
      </span>
    </div>
  );
}

function Vista({ estado, sucesos, pieza }: Props) {
  const tratada = laDeAhora(sucesos);
  return (
    <div className="lpd banco__desliza">
      <p className="lpd-como">{`${conMayuscula(COMO[estado.disposicion])}.`}</p>
      <p className="lpd-leyenda">
        <span>
          <i data-de-mover="" aria-hidden="true" />
          para mover
        </span>
        <span>
          <i aria-hidden="true" />
          para pintar
        </span>
      </p>
      <p className="lpd-que">
        <span>{conMayuscula(QUE[estado.recorrido])}</span>
        <span>{tratada === null ? '' : `ahora, la ${tratada.particula}`}</span>
      </p>
      <div className="lpd-memoria" {...pieza('memoria')}>
        {lineasDibujadas(estado, sucesos).map((linea) => (
          <Linea key={linea.id} linea={linea} pieza={pieza} />
        ))}
      </div>
      <Cuenta estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeLasDisposiciones, { Vista, viajes, ajustes });
