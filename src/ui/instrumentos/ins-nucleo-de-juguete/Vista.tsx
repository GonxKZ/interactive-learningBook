/**
 * El programa entero está puesto sobre la mesa, una ficha por instrucción, y la ventana es un marco que se desliza sobre
 * él: empieza en la más antigua que no se ha retirado y llega hasta donde le dan sus sitios. Lo que está fuera del
 * marco, el núcleo no lo ve. Debajo están las unidades, con las que empiezan en este ciclo.
 */
import { dentro } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import { mesaDelNucleo } from '#dominio/instrumentos/ins-nucleo-de-juguete/instrumento.ts';
import type { Clase } from '#dominio/instrumentos/ins-nucleo-de-juguete/programas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';
import {
  abreviado,
  aspectoDe,
  bordeDe,
  CASILLA,
  cuentasDe,
  empiezanEn,
  eslabonesDe,
  filasDe,
  hechoDe,
  idDeInstruccion,
  idDeUnidad,
  loQueCabe,
  sitioDe,
} from './geometria.ts';
import type { Aspecto } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelNucleo>;
type Suyo = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

function Ficha({
  estado,
  lugar,
  filas,
  cabe,
  pieza,
}: Suyo & { readonly lugar: number; readonly filas: number; readonly cabe: boolean }) {
  const { programa } = estado;
  const conCadenas = programa.some(({ usa }) => usa.length > 0);
  const { columna, fila } = sitioDe(lugar, filas);
  const medidas: Medidas = {
    '--columna': columna + 1,
    '--fila': fila + 1,
    '--hecho': hechoDe(estado, lugar),
  };
  return (
    <span
      className="juguete-ficha"
      style={medidas}
      data-aspecto={aspectoDe(estado, lugar)}
      data-cabe={si(cabe)}
      {...pieza(idDeInstruccion(lugar))}
    >
      <span>
        <b>{lugar + 1}</b>
        <code>{abreviado(programa[lugar]?.texto ?? '', conCadenas)}</code>
      </span>
    </span>
  );
}

function Programa({ estado, pieza, relacion }: Suyo & Pick<Props, 'relacion'>) {
  const { programa } = estado;
  const filas = filasDe(estado);
  const columnas = Math.ceil(programa.length / filas);
  const marco = loQueCabe(estado);
  const medidas: Medidas = { '--columnas': columnas, '--filas': filas };
  return (
    <div className="juguete-programa" style={medidas}>
      <svg
        className="juguete-marco"
        viewBox={`0 0 ${columnas * CASILLA} ${filas * CASILLA}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        {marco !== null && <path d={bordeDe(marco, filas)} />}
      </svg>
      {programa.map((_, lugar) => (
        <Ficha
          key={lugar}
          estado={estado}
          lugar={lugar}
          filas={filas}
          cabe={marco !== null && lugar >= marco[0] && lugar <= marco[1]}
          pieza={pieza}
        />
      ))}
      <svg
        className="juguete-cadenas"
        viewBox={`0 0 ${columnas * CASILLA} ${filas * CASILLA}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        {eslabonesDe(estado).map(({ de, a, espera, camino }) => (
          <path key={`${de} ${a}`} d={camino} {...(espera ? relacion(de, a) : {})} />
        ))}
      </svg>
    </div>
  );
}

const COMO_SE_CUENTAN: Readonly<Partial<Record<Aspecto, string>>> = {
  espera: 'esperan un dato',
  'sin-unidad': 'sin unidad',
  'en-marcha': 'en marcha',
  hecha: 'hechas',
};

/** Lo que hay dentro, contado. Hace de leyenda de las fichas. */
const Cuentas = ({ estado }: Pick<Props, 'estado'>) => (
  <p className="juguete-cuentas">
    {cuentasDe(estado).map(({ aspecto, cuantas }) => (
      <span key={aspecto} data-hay={si(cuantas > 0)}>
        <i data-aspecto={aspecto} aria-hidden /> <b>{cuantas}</b> {COMO_SE_CUENTAN[aspecto]}
      </span>
    ))}
  </p>
);

const UNIDADES: readonly (readonly [Clase, string])[] = [
  ['suma', 'Suman'],
  ['multiplicacion', 'Multiplica'],
  ['lectura', 'Leen'],
];

function Unidades({ estado, pieza }: Suyo) {
  return (
    <div className="juguete-unidades" {...pieza('unidades')}>
      {UNIDADES.map(([clase, nombre]) => {
        const empiezan = empiezanEn(estado, clase);
        const cuantas: Medidas = { '--cuantas': estado.unidades[clase] };
        return (
          <span key={clase} className="juguete-unidad" style={cuantas} {...pieza(idDeUnidad(clase))}>
            <span>{nombre}</span>
            <span className="juguete-entradas">
              {Array.from({ length: estado.unidades[clase] }, (_, cual) => {
                const quien = empiezan[cual];
                return (
                  <i key={cual} data-ocupada={si(quien !== undefined)}>
                    {quien === undefined ? '' : quien + 1}
                  </i>
                );
              })}
            </span>
          </span>
        );
      })}
    </div>
  );
}

function Vista({ estado, medio, pieza, relacion }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-aspecto="en-marcha"]', estado.ciclo);
  const { instrucciones, ventana } = estado;
  const enFase = (cual: 'fuera' | 'retirada'): number =>
    instrucciones.filter(({ fase }) => fase === cual).length;
  const medidas: Medidas = { '--filas': filasDe(estado) };
  return (
    <div className="juguete banco__desliza" ref={dibujo} style={medidas} data-medio={medio}>
      <p className="juguete-cabecera">
        <span {...pieza('retiradas')}>
          Retiradas <b data-valor>{enFase('retirada')}</b>
        </span>
        <span {...pieza('ventana')}>
          Ventana <b data-valor>{`${dentro(estado).length} de ${ventana}`}</b>
        </span>
        <span {...pieza('por-entrar')}>
          Por entrar <b data-valor>{enFase('fuera')}</b>
        </span>
      </p>
      <div className="banco__desliza">
        <Programa estado={estado} pieza={pieza} relacion={relacion} />
      </div>
      <Cuentas estado={estado} />
      <Unidades estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelNucleo, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['la-ventana-justa'],
});
