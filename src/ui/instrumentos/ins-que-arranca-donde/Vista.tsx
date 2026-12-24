/**
 * Una tabla impresa. Cada columna es una tarjeta, con un hueco entre generaciones, y cada renglón es una de las
 * traducciones que lleva el ejecutable, con una franja en las tarjetas en las que vale.
 */
import type { CSSProperties } from 'react';
import { mesaDeQueArrancaDonde } from '#dominio/instrumentos/ins-que-arranca-donde/instrumento.ts';
import type { Configuracion, Final } from '#dominio/instrumentos/ins-que-arranca-donde/instrumento.ts';
import { traducciones, usada } from '#dominio/instrumentos/ins-que-arranca-donde/piezas.ts';
import type { Traduccion } from '#dominio/instrumentos/ins-que-arranca-donde/piezas.ts';
import {
  TARJETAS,
  ULTIMA_DE_LA_13,
  VIRTUALES,
  conPunto,
  versionDeCuda,
  versionDePtx,
} from '#dominio/instrumentos/ins-que-arranca-donde/reglas.ts';
import type { Tarjeta } from '#dominio/instrumentos/ins-que-arranca-donde/reglas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeQueArrancaDonde>;

/** En qué columna de la rejilla va cada tarjeta. La 3 y la 7 son los huecos entre generaciones. */
const COLUMNAS: Readonly<Record<Tarjeta, number>> = { 75: 2, 80: 4, 86: 5, 89: 6, 90: 8 };
const enSuColumna = (tarjeta: Tarjeta): CSSProperties => ({ gridColumn: COLUMNAS[tarjeta] });

/** Los cinco cubins y el PTX. */
const RENGLONES = TARJETAS.length + 1;

/** Con dos historias en una página, los renglones en blanco no ocupan nada. */
const renglonesDe = (escritos: number): CSSProperties & Readonly<Record<'--renglones', string>> => {
  const vacios = RENGLONES - escritos;
  const llenos = escritos === 0 ? '' : `repeat(${escritos}, minmax(1.75rem, auto))`;
  return { '--renglones': vacios === 0 ? llenos : `${llenos} repeat(${vacios}, 0)` };
};

function Tarjetas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return TARJETAS.map((tarjeta) =>
    tarjeta === estado.con.tarjeta ? (
      <span
        key={tarjeta}
        className="donde__tarjeta"
        data-esta=""
        style={enSuColumna(tarjeta)}
        {...pieza('tarjeta')}
      >
        <b data-valor>{conPunto(tarjeta)}</b>
      </span>
    ) : (
      <span key={tarjeta} className="donde__tarjeta" style={enSuColumna(tarjeta)} aria-hidden="true">
        {conPunto(tarjeta)}
      </span>
    ),
  );
}

function Renglon({
  una,
  lugar: renglon,
  estado,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly una: Traduccion; readonly lugar: number }) {
  const { con, final } = estado;
  const valor = una.motivos[TARJETAS.indexOf(con.tarjeta)] === 'vale' ? 'sí' : 'no';
  return (
    <span
      className="donde__traduccion"
      data-ptx={una.esPtx ? '' : undefined}
      data-usada={usada(estado) === una.id ? '' : undefined}
      data-sin-leer={una.esPtx && final?.tipo === 'ptx-demasiado-nuevo' ? '' : undefined}
      // Debajo de los números de las tarjetas. Si faltan traducciones, quedan renglones en blanco.
      style={{ gridRow: renglon + 2 }}
      {...pieza(una.id)}
    >
      <span className="donde__nombre">
        <small>{una.esPtx ? `PTX ${versionDePtx(con.compilador)}` : 'cubin'}</small> {una.nombre}
      </span>
      {una.mirada &&
        TARJETAS.map((tarjeta, lugar) =>
          una.motivos[lugar] === 'vale' ? (
            <i
              key={tarjeta}
              className="donde__franja"
              data-sigue={una.motivos[lugar - 1] === 'vale' ? '' : undefined}
              data-acaba={una.motivos[lugar + 1] === 'vale' ? undefined : ''}
              // La de un PTX pasa por encima del hueco entre dos generaciones.
              data-salta={tarjeta === 80 || tarjeta === 90 ? '' : undefined}
              style={enSuColumna(tarjeta)}
            />
          ) : null,
        )}
      <b data-valor style={enSuColumna(con.tarjeta)}>
        {una.mirada ? valor : '–'}
      </b>
    </span>
  );
}

const RESULTADO: Readonly<Record<Final['tipo'], readonly [string, string]>> = {
  'con-cubin': ['arranca', 'con un cubin'],
  traducido: ['arranca', 'con el PTX traducido'],
  'sin-nada-que-valga': ['error 209', 'nada vale para esta tarjeta'],
  'ptx-demasiado-nuevo': ['error 222', 'el PTX es demasiado nuevo'],
  vacio: ['no lleva nada', ''],
};

function Vista({ estado, pieza, medio }: Props) {
  const { con, final } = estado;
  const [resultado, detalle] = final === null ? ['', ''] : RESULTADO[final.tipo];
  const escritas = traducciones(estado);
  return (
    <div
      className="donde"
      data-en-papel={medio === 'papel' ? '' : undefined}
      style={renglonesDe(escritas.length)}
    >
      <i className="donde__columna" style={enSuColumna(con.tarjeta)} />
      <span className="donde__ejecutable" {...pieza('ejecutable')}>
        <span>Ejecutable</span> <b data-valor>CUDA {versionDeCuda(con.compilador)}</b>
      </span>
      <Tarjetas estado={estado} pieza={pieza} />
      {escritas.map((una, lugar) => (
        <Renglon key={una.id} una={una} lugar={lugar} estado={estado} pieza={pieza} />
      ))}
      {Array.from({ length: RENGLONES - escritas.length }, (_, falta) => (
        <i key={falta} className="donde__en-blanco" style={{ gridRow: RENGLONES + 1 - falta }} />
      ))}
      <span className="donde__pie" data-cual="controlador" {...pieza('controlador')}>
        <span>Controlador</span>
        <span>
          <b data-valor>CUDA {versionDeCuda(con.controlador)}</b>{' '}
          <span>lee hasta PTX {versionDePtx(con.controlador)}</span>
        </span>
      </span>
      {final !== null && (
        <span className="donde__pie" data-cual="final" {...pieza('final')}>
          <span>Resultado</span>
          <span>
            <b data-valor>{resultado}</b> <span>{detalle}</span>
          </span>
        </span>
      )}
    </div>
  );
}

/** Lo que se puede llevar en cubins. Con estos se ven todos los casos. */
const JUEGOS: readonly (readonly Tarjeta[])[] = [[], [75], [80], [86], [89], [90], [75, 89], TARJETAS];
const claveDe = (cubins: readonly Tarjeta[]): string => (cubins.length === 0 ? 'ninguno' : cubins.join('-'));
const rotuloDe = (cubins: readonly Tarjeta[]): string => {
  if (cubins.length === 0) return 'Ninguno';
  return cubins.length === TARJETAS.length
    ? 'Los cinco'
    : cubins.map((cubin) => `\`sm_${cubin}\``).join(' y ');
};

const AJUSTES: readonly Ajuste<Configuracion>[] = [
  {
    id: 'cubins',
    clase: 'elegir',
    rotulo: 'Cubins',
    opciones: JUEGOS.map((cubins) => ({ valor: claveDe(cubins), rotulo: rotuloDe(cubins) })),
    leer: ({ cubins }) => claveDe(cubins),
    poner: (con, valor) => ({
      ...con,
      cubins: JUEGOS.find((cubins) => claveDe(cubins) === valor) ?? con.cubins,
    }),
  },
  {
    id: 'ptx',
    clase: 'elegir',
    rotulo: 'PTX',
    opciones: [
      { valor: 'ninguno', rotulo: 'Ninguno' },
      ...VIRTUALES.map((virtual) => ({ valor: virtual, rotulo: `\`compute_${virtual}\`` })),
    ],
    leer: ({ ptx }) => ptx ?? 'ninguno',
    poner: (con, valor) => ({ ...con, ptx: VIRTUALES.find((virtual) => virtual === valor) ?? null }),
  },
  {
    id: 'tarjeta',
    clase: 'elegir',
    rotulo: 'Tarjeta',
    opciones: TARJETAS.map((tarjeta) => ({ valor: String(tarjeta), rotulo: conPunto(tarjeta) })),
    leer: ({ tarjeta }) => String(tarjeta),
    poner: (con, valor) => ({
      ...con,
      tarjeta: TARJETAS.find((tarjeta) => String(tarjeta) === valor) ?? con.tarjeta,
    }),
  },
  {
    id: 'compilador',
    clase: 'numero',
    rotulo: 'Compilado con',
    minimo: 0,
    maximo: ULTIMA_DE_LA_13,
    escribir: (cuda) => `CUDA ${versionDeCuda(cuda)}`,
    leer: ({ compilador }) => compilador,
    poner: (con, compilador) => ({ ...con, compilador }),
  },
  {
    id: 'controlador',
    clase: 'numero',
    rotulo: 'Controlador',
    minimo: 0,
    maximo: ULTIMA_DE_LA_13,
    escribir: (cuda) => `CUDA ${versionDeCuda(cuda)}`,
    leer: ({ controlador }) => controlador,
    poner: (con, controlador) => ({ ...con, controlador }),
  },
];

const viajes = ({ sucesos, estado }: Pick<Props, 'sucesos' | 'estado'>): readonly Viaje[] => {
  const desde = usada(estado);
  if (desde === null || !sucesos.some(({ tipo }) => tipo === 'acaba')) return [];
  return [{ desde, hacia: 'tarjeta', que: desde === 'ejecutable/ptx' ? 'traducido' : 'cubin' }];
};

export default registrarVista(mesaDeQueArrancaDonde, {
  Vista,
  viajes,
  ajustes: AJUSTES,
  ajustables: ['cuatro-casos'],
});
