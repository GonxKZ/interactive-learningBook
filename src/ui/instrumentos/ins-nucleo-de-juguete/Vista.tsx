/**
 * Una bandeja con un sitio para cada instrucción que cabe dentro. Entran por arriba, en orden, y se van por abajo, en
 * orden también; en medio, cada una empieza en cuanto le llega lo que espera y hay una unidad para ella.
 */
import type { CSSProperties } from 'react';
import { dentro, terminado } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import { mesaDelNucleo } from '#dominio/instrumentos/ins-nucleo-de-juguete/instrumento.ts';
import type { Clase } from '#dominio/instrumentos/ins-nucleo-de-juguete/programas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  aspectoDe,
  COLUMNAS,
  cuentasDe,
  empiezanEn,
  enlacesDe,
  filasDe,
  hechoDe,
  idDeInstruccion,
  idDeUnidad,
  registroDe,
  SITIO,
  sitioDe,
} from './geometria.ts';
import type { Aspecto } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelNucleo>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
type Suyo = Pick<Props, 'estado' | 'pieza'>;

const siEs = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Lo que se ve además del número, para que no dependa del color: una marca por cada manera de estar. */
const MARCAS: Readonly<Partial<Record<Aspecto, string>>> = {
  'sin-unidad': 'M8 2v7M8 12v2',
  'en-marcha': 'M5 3l7 5-7 5Z',
  hecha: 'M3 8l4 4 6-8',
};

function Marca({ aspecto }: { readonly aspecto: Aspecto }) {
  const camino = MARCAS[aspecto];
  return camino === undefined ? null : (
    <svg className="juguete-marca" viewBox="0 0 16 16" data-aspecto={aspecto} aria-hidden>
      <path d={camino} />
    </svg>
  );
}

// — Las que no están dentro —————————————————————————————————————————————————————————————————

/** Una cola o una pila de sellos, que se recorre de lado. */
function Cinta({
  grupo,
  rotulo,
  lugares,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly grupo: 'por-entrar' | 'retiradas';
  readonly rotulo: string;
  readonly lugares: readonly number[];
}) {
  return (
    <div className="juguete-cinta" data-grupo={grupo}>
      <span {...pieza(grupo)}>
        {rotulo} <b>{lugares.length}</b>
      </span>
      <div className="juguete-sellos banco__desliza">
        {lugares.map((lugar) => (
          <i key={lugar} {...pieza(idDeInstruccion(lugar))}>
            {lugar + 1}
          </i>
        ))}
      </div>
    </div>
  );
}

// — La ventana ——————————————————————————————————————————————————————————————————————————————

function Ficha({ estado, lugar, pieza }: Suyo & { readonly lugar: number }) {
  const { programa, ventana } = estado;
  const texto = programa[lugar]?.texto ?? '';
  const aspecto = aspectoDe(estado, lugar);
  const sitio = sitioDe(lugar, ventana);
  const medidas: Medidas = {
    '--columna': (sitio % COLUMNAS) + 1,
    '--fila': Math.floor(sitio / COLUMNAS) + 1,
    '--hecho': aspecto === 'en-marcha' ? hechoDe(estado, lugar) : 0,
  };
  return (
    <div className="juguete-ficha" style={medidas} data-aspecto={aspecto} {...pieza(idDeInstruccion(lugar))}>
      <b>{lugar + 1}</b>
      <code className="juguete-corto">{registroDe(texto)}</code>
      <code className="juguete-largo">{texto}</code>
      <Marca aspecto={aspecto} />
    </div>
  );
}

const COMO_SE_CUENTAN: Readonly<Partial<Record<Aspecto, string>>> = {
  espera: 'esperan un dato',
  'sin-unidad': 'sin unidad',
  'en-marcha': 'en marcha',
  hecha: 'hechas',
};

function Ventana({ estado, pieza, relacion }: Suyo & Pick<Props, 'relacion'>) {
  const { ventana } = estado;
  const ocupantes = dentro(estado);
  return (
    <div className="juguete-ventana">
      <p className="juguete-titulo" data-llena={siEs(ocupantes.length === ventana)}>
        <span {...pieza('ventana')}>
          Ventana <b>{ocupantes.length}</b> de {ventana}
        </span>
      </p>
      <div className="juguete-bandeja banco__desliza">
        <div className="juguete-sitios">
          {Array.from({ length: ventana }, (_, sitio) => (
            <i key={sitio} className="juguete-sitio" />
          ))}
          <svg
            className="juguete-enlaces"
            viewBox={`0 0 ${COLUMNAS * SITIO} ${filasDe(estado) * SITIO}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            {enlacesDe(estado).map(({ de, a, camino }) => (
              <path key={`${de} ${a}`} d={camino} {...relacion(de, a)} />
            ))}
          </svg>
          {ocupantes.map((lugar) => (
            <Ficha key={lugar} estado={estado} lugar={lugar} pieza={pieza} />
          ))}
        </div>
      </div>
      <p className="juguete-cuentas">
        {cuentasDe(estado).map(({ aspecto, cuantas }) => (
          <span key={aspecto} data-hay={siEs(cuantas > 0)}>
            <Marca aspecto={aspecto} />
            <b>{cuantas}</b> {COMO_SE_CUENTAN[aspecto]}
          </span>
        ))}
      </p>
    </div>
  );
}

// — Las unidades ————————————————————————————————————————————————————————————————————————————

const UNIDADES: readonly (readonly [Clase, string])[] = [
  ['suma', 'Suma'],
  ['multiplicacion', 'Multiplica'],
  ['lectura', 'Lee'],
];

function Unidades({ estado, pieza }: Suyo) {
  return (
    <div className="juguete-unidades" {...pieza('unidades')}>
      {UNIDADES.map(([clase, nombre]) => {
        const empiezan = empiezanEn(estado, clase);
        const dentroDeElla = estado.instrucciones.filter(
          ({ fase }, lugar) => fase === 'en-marcha' && estado.programa[lugar]?.clase === clase,
        ).length;
        return (
          <div key={clase} className="juguete-unidad" {...pieza(idDeUnidad(clase))}>
            <span>
              {nombre}
              {dentroDeElla > 0 && <b> {dentroDeElla}</b>}
            </span>
            <span className="juguete-entradas">
              {Array.from({ length: estado.unidades[clase] }, (_, cual) => {
                const quien = empiezan[cual];
                return (
                  <i key={cual} data-ocupada={siEs(quien !== undefined)}>
                    {quien === undefined ? '' : quien + 1}
                  </i>
                );
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Vista({ estado, pieza, relacion }: Props) {
  const { ciclo, instrucciones } = estado;
  const enFase = (cual: 'fuera' | 'retirada') =>
    instrucciones.flatMap(({ fase }, lugar) => (fase === cual ? [lugar] : []));
  const medidas: Medidas = { '--filas': filasDe(estado) };
  return (
    <div className="juguete banco__desliza" style={medidas}>
      <p className="juguete-ciclo">
        <b>Ciclo {ciclo}</b>
        {terminado(estado) && <span>Ha terminado</span>}
      </p>
      <Cinta grupo="por-entrar" rotulo="Por entrar" lugares={enFase('fuera')} pieza={pieza} />
      <Ventana estado={estado} pieza={pieza} relacion={relacion} />
      <Unidades estado={estado} pieza={pieza} />
      <Cinta grupo="retiradas" rotulo="Retiradas" lugares={enFase('retirada').toReversed()} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelNucleo, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['la-ventana-justa'],
});
