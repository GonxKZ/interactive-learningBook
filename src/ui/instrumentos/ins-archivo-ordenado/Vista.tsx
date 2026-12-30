import type { CSSProperties } from 'react';
import { clavesDe } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Ventana } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import { mesaDelArchivoOrdenado } from '#dominio/instrumentos/ins-archivo-ordenado/instrumento.ts';
import { elementos } from '#dominio/instrumentos/ins-archivo-ordenado/narracion.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { porCadaUna, trozos, ventanas } from './geometria.ts';
import type { TrozoDibujado, VentanaMirada } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDelArchivoOrdenado>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

function Trozo({ trozo, pieza }: { readonly trozo: TrozoDibujado } & Pick<Props, 'pieza'>) {
  return (
    <span className="aho-trozo" {...pieza(trozo.id)}>
      {trozo.casillas.map(({ clave, alto, tocada, nueva }, cual) => (
        <span
          key={cual}
          className="aho-casilla"
          data-tocada={si(tocada)}
          data-nueva={si(nueva)}
          style={conVariables({ '--parte': alto })}
        >
          {clave !== null && <span>{clave}</span>}
        </span>
      ))}
    </span>
  );
}

const donde = (ultima: Ventana | null): string => {
  if (ultima === null) return 'todavía nada';
  const { desde, cuantas } = ultima;
  return `${cuantas === 1 ? '1 casilla' : `${cuantas} casillas`}, desde la ${desde}`;
};

const comoEsta = ({ como, tiene, caben }: VentanaMirada): string =>
  ({ llena: 'llena', repartida: `${tiene} de ${caben}`, 'sin-mirar': '' })[como];

function LoUltimo({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  return (
    <div className="aho-ventana" {...pieza('ventana')}>
      <span className="aho-rotulo">
        se reescriben <b data-valor>{donde(estado.ultima)}</b>
      </span>
      {estado.huecos ? (
        <span className="aho-ventanas">
          {ventanas(estado, sucesos).map((ventana) => (
            <span key={ventana.cuantas} data-como={ventana.como}>
              <span>{`de ${ventana.cuantas}`}</span>
              <b>{comoEsta(ventana)}</b>
            </span>
          ))}
        </span>
      ) : (
        <span className="aho-nota">Desde la clave que entra hasta la última.</span>
      )}
    </div>
  );
}

function Vista({ estado, sucesos, pieza }: Props) {
  const { huecos, casillas, pendientes, movidas, metidas } = estado;
  const [siguiente] = pendientes;
  return (
    <div className="aho banco__desliza">
      <p className="aho-como">
        <b>{huecos ? 'Con huecos' : 'Sin huecos'}</b>
        <span>{siguiente === undefined ? '' : `después, el ${siguiente}`}</span>
      </p>
      <div className="aho-array" {...pieza('array')}>
        <span className="aho-rotulo">
          array <span data-valor>{elementos(clavesDe(casillas).length)}</span>
        </span>
        <span className="aho-casillas">
          {trozos(estado, sucesos).map((trozo) => (
            <Trozo key={trozo.id} trozo={trozo} pieza={pieza} />
          ))}
        </span>
      </div>
      <LoUltimo estado={estado} sucesos={sucesos} pieza={pieza} />
      <div className="aho-cuenta" {...pieza('cuenta')}>
        <span>
          <b data-valor>{numeroEscrito(movidas)}</b> escritos
        </span>
        <span>
          <b>{metidas}</b> {metidas === 1 ? 'ha entrado' : 'han entrado'}
        </span>
        <span>
          <b>{numeroEscrito(porCadaUna(estado))}</b> por cada uno
        </span>
      </div>
    </div>
  );
}

export default registrarVista(mesaDelArchivoOrdenado, {
  Vista,
  viajes,
  ajustes,
  acciones: accionesDelLector,
});
