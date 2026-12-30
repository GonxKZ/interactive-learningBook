/**
 * Un procesador, una memoria y un tubo por el que cabe una palabra. Lo que ha cruzado se va apuntando en tres
 * cuentas, una marca por palabra: al final se ve cuánto de todo ese ir y venir era la suma.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelCuelloDeBotella } from '#dominio/instrumentos/ins-cuello-de-botella/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-cuello-de-botella/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustables, ajustes } from './ajustes.ts';
import { CUENTAS, memoriasDe, pasoDeLaCuenta } from './geometria.ts';
import type { Memoria } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelCuelloDeBotella>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

/** Lo que dice de una pieza su ficha: aquí no se vuelve a calcular nada. */
const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDelCuelloDeBotella.motor.examinar(estado, id)?.valor ?? '';

function Procesador({ estado, pieza }: DeEstado) {
  return (
    <div className="tubo-procesador" {...pieza('procesador')}>
      <b>Procesador</b>
      <span className="tubo-orden" data-valor>
        {valorDe(estado, 'procesador')}
      </span>
      <span>
        acumulador <b>{estado.maquina.acumulador}</b>
      </span>
    </div>
  );
}

/** El tubo, con la palabra que lleva y hacia dónde va. */
function Tubo({
  memoria: { id, tubo, viaje },
  lugar,
  pieza,
  relacion,
}: Pick<Props, 'pieza' | 'relacion'> & { readonly memoria: Memoria; readonly lugar: number }) {
  return (
    <div className="tubo-tubo" data-lugar={lugar} data-sentido={viaje?.sentido} {...pieza(tubo)}>
      <span className="tubo-palabra" data-clase={viaje?.clase} data-valor>
        {viaje?.valor ?? '–'}
      </span>
      <span className="tubo-flecha" {...relacion(tubo, viaje?.sentido === 'va' ? id : 'procesador')} />
    </div>
  );
}

function MemoriaDibujada({
  memoria: { id, nombre, celdas },
  lugar,
  pieza,
}: Pick<Props, 'pieza'> & { readonly memoria: Memoria; readonly lugar: number }) {
  return (
    <div className="tubo-memoria" data-lugar={lugar} {...pieza(id)}>
      <b>{nombre}</b>
      <div className="tubo-celdas">
        {celdas.map(({ celda, numero, orden, nombre: suyo, toca, clase }) => (
          <span
            key={celda}
            className="tubo-celda"
            data-toca={toca ?? undefined}
            data-clase={clase ?? undefined}
            data-nombre={suyo ?? undefined}
          >
            <i>{celda}</i>
            <b>{numero}</b>
            <span>{orden ?? suyo}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Cuentas({ estado, pieza, pasos }: DeEstado & Pick<Props, 'pasos'>) {
  return (
    <div className="tubo-cuentas" style={medidas({ '--palabra': pasoDeLaCuenta(pasos) })}>
      {CUENTAS.map(([id, clase, nombre]) => (
        <p key={id} data-clase={clase} {...pieza(id)}>
          <span>{nombre}</span>
          <span className="tubo-marcas" style={medidas({ '--cuantas': estado.cuenta[clase] })} aria-hidden />
          <b data-valor>{estado.cuenta[clase]}</b>
        </p>
      ))}
    </div>
  );
}

function Vista({ estado, pieza, relacion, pasos, medio }: Props) {
  const memorias = memoriasDe(estado);
  return (
    <div className="tubo" data-medio={medio} data-tubos={memorias.length}>
      <div className="tubo-maquina">
        <Procesador estado={estado} pieza={pieza} />
        {memorias.map((memoria, lugar) => (
          <Tubo key={memoria.tubo} memoria={memoria} lugar={lugar} pieza={pieza} relacion={relacion} />
        ))}
        {memorias.map((memoria, lugar) => (
          <MemoriaDibujada key={memoria.id} memoria={memoria} lugar={lugar} pieza={pieza} />
        ))}
      </div>
      <Cuentas estado={estado} pieza={pieza} pasos={pasos} />
    </div>
  );
}

export default registrarVista(mesaDelCuelloDeBotella, { Vista, viajes, ajustes, ajustables });
