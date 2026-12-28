/**
 * El número arriba, cortado en trozos de siete bits, y debajo lo que se manda, como un tren. Cada byte es un vagón, y su
 * primer bit, el enganche: si es un 1, detrás viene otro. El de cola no lleva. Al leer se va de vagón en vagón hasta él.
 */
import type { ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelVarint } from '#dominio/instrumentos/ins-codificar-varint/instrumento.ts';
import {
  cuantosBytes,
  enHexadecimal,
  pendientes,
  sigue,
  trozoDe,
} from '#dominio/instrumentos/ins-codificar-varint/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-codificar-varint/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelVarint>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const fichaDe = (estado: Estado, id: IdPieza): { readonly nombre: string; readonly valor: string } =>
  mesaDelVarint.motor.examinar(estado, id) ?? { nombre: '', valor: '' };

/** El sitio en el que se está: el trozo recién cortado o, al leer, el que se acaba de recuperar. */
const actual = (estado: Estado): number =>
  pendientes(estado) === '' && estado.leidos > 0 ? estado.leidos - 1 : estado.bytes.length - 1;

function marcaDe(lugar: number, estado: Estado): Marca | undefined {
  if (lugar === actual(estado)) return 'activa';
  return lugar < (estado.leidos > 0 ? estado.leidos : estado.bytes.length) ? 'usada' : undefined;
}

/** Los bits del número, el de más peso a la izquierda, partidos por donde se van a cortar. */
function Trozos({ estado, pieza }: DeEstado) {
  const cuantos = cuantosBytes(estado);
  return (
    <div className="varint-trozos">
      {Array.from({ length: cuantos }, (_, i) => cuantos - 1 - i).map((lugar) => (
        <span
          key={lugar}
          className="varint-trozo formas-caja"
          data-marca={marcaDe(lugar, estado)}
          {...pieza(`trozo/${String(lugar)}`)}
        >
          <b data-valor>{trozoDe(estado, lugar)}</b>
        </span>
      ))}
    </div>
  );
}

/** Un vagón por byte, con los que faltan por hacer en su sitio y sin nada dentro. */
function Tren({ estado, pieza, relacion }: DeEstado & Pick<Props, 'relacion'>) {
  const { bytes } = estado;
  return (
    <div className="varint-tren">
      {Array.from({ length: cuantosBytes(estado) }, (_, lugar) => {
        const byte = bytes[lugar];
        const id = `byte/${String(lugar)}`;
        if (byte === undefined)
          return <span key={lugar} className="varint-vagon formas-caja" data-marca="vacia" />;
        const trozo = (byte % 128).toString(2).padStart(7, '0');
        return (
          <span key={lugar} className="varint-sitio" data-sigue={sigue(byte) ? '' : undefined}>
            <span className="varint-vagon formas-caja" data-marca={marcaDe(lugar, estado)} {...pieza(id)}>
              <b data-valor>{enHexadecimal(byte)}</b>
              <small>
                <u>{sigue(byte) ? 1 : 0}</u>
                {trozo.slice(0, 3)}
                <br />
                {trozo.slice(3)}
              </small>
            </span>
            {lugar + 1 < bytes.length && (
              <i className="varint-enganche" {...relacion(id, `byte/${String(lugar + 1)}`)} />
            )}
          </span>
        );
      })}
    </div>
  );
}

const Renglon = ({
  estado,
  id,
  pieza,
  children,
}: DeEstado & { readonly id: IdPieza; readonly children?: ReactNode }) => {
  const { nombre, valor } = fichaDe(estado, id);
  return (
    <p className="varint-renglon" {...pieza(id)}>
      <span>{nombre.replaceAll('`', '')}</span> <b data-valor>{valor}</b>
      {children}
    </p>
  );
};

function Vista({ estado, paso, pieza, relacion }: Props) {
  const { como } = estado.configuracion;
  return (
    <Dibujo paso={paso}>
      <div className="varint">
        <Renglon estado={estado} id="numero" pieza={pieza}>
          {como === 'sint32' && <small> en ZigZag, {BigInt(`0b${estado.bits}`).toString()}</small>}
        </Renglon>
        <Trozos estado={estado} pieza={pieza} />
        <Renglon estado={estado} id="mensaje" pieza={pieza} />
        <Tren estado={estado} pieza={pieza} relacion={relacion} />
        <Renglon estado={estado} id="leido" pieza={pieza} />
        <Renglon estado={estado} id="fijo" pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelVarint, { Vista, ajustes, ajustables });
