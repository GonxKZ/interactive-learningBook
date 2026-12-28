/**
 * Tres sucursales unidas por tubos neumáticos, uno en cada sentido. Las cápsulas claras llevan dinero y las oscuras, un marcador.
 * La que está más cerca de la salida es la primera que llega, y se toca para que llegue. Al anotarse, el botón de la foto de una
 * sucursal se cambia por la foto: lo que tenía y lo que le venía de camino.
 */
import type { ReactNode } from 'react';
import {
  CANALES,
  colaDe,
  HAY,
  haEmpezadoLaFoto,
  laDe,
  SUCURSALES,
  total,
} from '#dominio/instrumentos/ins-marcadores-de-chandy-lamport/banco.ts';
import type { Canal, Mensaje, Nombre } from '#dominio/instrumentos/ins-marcadores-de-chandy-lamport/banco.ts';
import {
  mesaDeLosMarcadores,
  puede,
} from '#dominio/instrumentos/ins-marcadores-de-chandy-lamport/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-marcadores-de-chandy-lamport/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosMarcadores>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/* — Las cápsulas ————————————————————————————————————————————————————————————————— */

/** Una cápsula con dinero o, si no lleva nada, la cámara de un marcador. */
const Capsula = ({ cuanto }: { readonly cuanto: number | null }): ReactNode =>
  cuanto === null ? (
    <svg viewBox="0 0 32 20" aria-hidden="true">
      <rect x="1" y="1" width="30" height="18" rx="9" />
      <path d="M9 7h3l1.5-2h5L20 7h3v8H9Z" />
      <circle cx="16" cy="11" r="2.6" />
    </svg>
  ) : (
    <b>{cuanto}</b>
  );

function Mandada({
  estado,
  canal,
  mensaje,
  lugar,
  actuar,
  medio,
}: { readonly canal: Canal; readonly mensaje: Mensaje; readonly lugar: number } & Con<
  'estado' | 'actuar' | 'medio'
>) {
  const accion: Accion = { tipo: 'llega', ...canal, lugar };
  const style: Medidas = { '--lugar': lugar };
  const suya = {
    className: 'tubos-capsula',
    'data-que': mensaje.cuanto === null ? 'marcador' : 'dinero',
    style,
  };
  return medio === 'papel' ? (
    <span {...suya}>
      <Capsula cuanto={mensaje.cuanto} />
    </span>
  ) : (
    <button
      type="button"
      {...suya}
      disabled={actuar === null || !puede(estado, accion)}
      aria-label={mesaDeLosMarcadores.motor.describir(accion, estado)}
      onClick={() => actuar?.(accion)}
    >
      <Capsula cuanto={mensaje.cuanto} />
    </button>
  );
}

/** Las puntas de flecha de un tubo, una en el sitio de cada cápsula. Si no caben todas, las últimas no se ven. */
const SITIOS = [0, 1, 2, 3, 4, 5] as const;

function UnTubo({
  estado,
  canal,
  actuar,
  medio,
}: { readonly canal: Canal } & Con<'estado' | 'actuar' | 'medio'>) {
  return (
    <div className="tubos-tubo" data-canal={`${canal.de}-${canal.a}`}>
      <span className="tubos-sentido">
        {SITIOS.map((sitio) => (
          <i key={sitio} />
        ))}
      </span>
      {colaDe(estado.banco, canal).map((mensaje, lugar) => (
        <Mandada
          key={mensaje.numero}
          estado={estado}
          canal={canal}
          mensaje={mensaje}
          lugar={lugar}
          actuar={actuar}
          medio={medio}
        />
      ))}
    </div>
  );
}

/* — Las sucursales ————————————————————————————————————————————————————————————————— */

function UnaSucursal({
  estado,
  nombre,
  pieza,
  actuar,
  medio,
}: { readonly nombre: Nombre } & Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const suya = laDe(estado.banco, nombre);
  const camino = suya.enCamino.reduce((suma, { cuanto }) => suma + cuanto, 0);
  return (
    <div className="tubos-sucursal" data-cual={nombre}>
      <p {...pieza(nombre)}>
        <small>{enMayuscula(nombre)}</small> <b data-valor>{suya.dinero}</b>
      </p>
      {suya.anotado !== null ? (
        <span className="tubos-foto">
          <b>{suya.anotado}</b>
          <small>{camino === 0 ? 'en la foto' : `+ ${camino} de camino`}</small>
        </span>
      ) : medio === 'papel' || haEmpezadoLaFoto(estado.banco) ? (
        <span className="tubos-foto" data-falta="">
          <small>sin anotar</small>
        </span>
      ) : (
        <button
          type="button"
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'anota', quien: nombre })}
        >
          empieza la foto
        </button>
      )}
    </div>
  );
}

function LaFoto({ estado: { banco }, pieza }: Con<'estado' | 'pieza'>) {
  const suma = total(banco);
  return (
    <p className="tubos-total" data-mal={suma !== null && suma !== HAY ? '' : undefined} {...pieza('foto')}>
      <small>la foto</small>
      <b data-valor>{suma ?? (haEmpezadoLaFoto(banco) ? 'a medias' : 'sin hacer')}</b>
      <small>hay {HAY}</small>
    </p>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <div className="tubos-ancho banco__desliza">
      <div className="tubos-banco">
        <i className="tubos-codo" data-codo="norte-sur" />
        <i className="tubos-codo" data-codo="sur-norte" />
        <i className="tubos-codo" data-codo="este-norte" />
        <i className="tubos-codo" data-codo="norte-este" />
        {CANALES.map((canal) => (
          <UnTubo
            key={`${canal.de}-${canal.a}`}
            estado={estado}
            canal={canal}
            actuar={actuar}
            medio={medio}
          />
        ))}
        {SUCURSALES.map((nombre) => (
          <UnaSucursal
            key={nombre}
            estado={estado}
            nombre={nombre}
            pieza={pieza}
            actuar={actuar}
            medio={medio}
          />
        ))}
        <LaFoto estado={estado} pieza={pieza} />
      </div>
    </div>
  </Dibujo>
);

/** Lo que llega va de una sucursal a la otra. */
const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'pasa' || suceso.paso.tipo !== 'llega') return [];
    const { de, a, lugar } = suceso.paso;
    const mensaje = colaDe(suceso.antes, { de, a })[lugar];
    return mensaje === undefined
      ? []
      : [{ desde: de, hacia: a, que: mensaje.cuanto === null ? 'marcador' : String(mensaje.cuanto) }];
  });

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'en-orden',
    rotulo: 'Los tubos respetan el orden',
    clase: 'activar',
    leer: ({ enOrden }) => enOrden,
    poner: (configuracion, enOrden) => ({ ...configuracion, enOrden }),
  },
];

export default registrarVista(mesaDeLosMarcadores, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['tres-sucursales', 'canales-en-desorden'],
  acciones: ({ banco }: Estado): readonly Accion[] =>
    SUCURSALES.filter((quien) => laDe(banco, quien).planes.length > 0).map((quien) => ({
      tipo: 'manda',
      quien,
    })),
});
