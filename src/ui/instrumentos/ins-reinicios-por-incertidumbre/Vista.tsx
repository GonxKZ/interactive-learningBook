/**
 * Cinco barras, una por dato, cortadas por donde cambian. La raya que las cruza es la marca de la transacción: de cada
 * una se ve lo que hay justo debajo. La franja que lleva delante es donde duda. Las barras crecen con el tiempo, así que
 * lo que se escribe mientras lee aparece por la derecha.
 */
import { Fragment } from 'react';
import { mesaDeLosReinicios } from '#dominio/instrumentos/ins-reinicios-por-incertidumbre/instrumento.ts';
import { DATOS, lasQueHay } from '#dominio/instrumentos/ins-reinicios-por-incertidumbre/motor.ts';
import type { Dato } from '#dominio/instrumentos/ins-reinicios-por-incertidumbre/motor.ts';
import { idDe } from '#dominio/instrumentos/ins-reinicios-por-incertidumbre/relato.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDeLosReinicios>;

/** El trozo de tiempo que se ve. Lo de antes se queda pegado a la izquierda. */
const [DESDE, HASTA] = [150, 430];
const RAYAS = [200, 300, 400];
/** Dónde cae un milisegundo, de 0 a 1. */
const enElEje = (ms: number): number => Math.min(1, Math.max(0, (ms - DESDE) / (HASTA - DESDE)));

function Fila({
  dato,
  estado,
  sucesos,
  pieza,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza'> & { readonly dato: Dato }) {
  const { ahora, leidos, atrasados } = estado;
  const versiones = lasQueHay(dato, ahora);
  const leida = leidos.find((uno) => uno.dato === dato)?.version;
  const ultimo = sucesos.at(-1);
  const seMira = (ultimo?.tipo === 'lee' || ultimo?.tipo === 'duda') && ultimo.dato === dato;
  const marcaDe = (version: number): Marca | undefined => {
    if (seMira && ultimo.version === version) return atrasados.includes(dato) ? 'mal' : 'activa';
    if (leida === version) return atrasados.includes(dato) ? 'mal' : 'usada';
    // Lo que había leído y la obliga a repetir.
    return ultimo?.tipo === 'duda' && ultimo.cambio?.dato === dato && ultimo.cambio.marca === version
      ? 'mal'
      : undefined;
  };
  return (
    <div className="dudas-fila" {...pieza(idDe(dato))}>
      <b>{dato}</b>
      <div>
        {versiones.map(({ marca }, cual) => {
          const medidas: Medidas = {
            '--desde': enElEje(marca),
            '--hasta': enElEje(versiones[cual + 1]?.marca ?? ahora),
          };
          return (
            <Fragment key={marca}>
              <i className="formas-caja" data-marca={marcaDe(marca)} style={medidas} />
              <small data-marca={marcaDe(marca)} style={medidas}>
                {marca}
              </small>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Vista({ estado, paso, sucesos, pieza }: Props) {
  const { marca, limite } = estado;
  const { motor } = mesaDeLosReinicios;
  const delMargen: Medidas = {
    '--desde': enElEje(marca ?? DESDE),
    '--hasta': enElEje(limite),
  };
  return (
    <Dibujo paso={paso}>
      <div className="dudas">
        <div className="dudas-barras">
          {DATOS.map((dato) => (
            <Fila key={dato} dato={dato} estado={estado} sucesos={sucesos} pieza={pieza} />
          ))}
          {marca !== null && (
            <div className="dudas-encima" data-sigue={limite > HASTA ? '' : undefined} style={delMargen}>
              {limite > marca && <i />}
              <b>{marca}</b>
            </div>
          )}
        </div>
        <div className="dudas-eje">
          {RAYAS.map((ms) => {
            const medidas: Medidas = { '--desde': enElEje(ms) };
            return (
              <small key={ms} style={medidas}>
                {ms}
              </small>
            );
          })}
        </div>
        {(['marca', 'margen'] as const).map((id) => {
          const ficha = motor.examinar(estado, id);
          return (
            <p key={id} className="dudas-dato" {...pieza(id)}>
              <span>{ficha?.nombre}</span> <b data-valor>{ficha?.valor}</b>
            </p>
          );
        })}
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDeLosReinicios, { Vista, ajustes, ajustables });
