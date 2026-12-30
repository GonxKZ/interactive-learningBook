import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { BITS, loQueHay } from '#dominio/instrumentos/ins-registro-de-perifericos/estado.ts';
import type {
  Acceso,
  Configuracion,
  Externo,
} from '#dominio/instrumentos/ins-registro-de-perifericos/estado.ts';
import { mesaDelRegistro } from '#dominio/instrumentos/ins-registro-de-perifericos/instrumento.ts';
import { comoVaLaSentencia } from '#dominio/instrumentos/ins-registro-de-perifericos/piezas.ts';
import type { ComoVa } from '#dominio/instrumentos/ins-registro-de-perifericos/piezas.ts';
import {
  escribirSentencia,
  interpretar,
  loQueVale,
  MAXIMO_DE_SENTENCIAS,
} from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import type { Registro } from '#dominio/instrumentos/ins-registro-de-perifericos/programa.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  casillasDelBus,
  enLetraYFlecha,
  loDeFuera,
  piezaDelRegistro,
  registrosQueLee,
  viajes,
} from './reparto.ts';

type Props = PropsDeVista<typeof mesaDelRegistro>;
type Trozo = Pick<Props, 'estado' | 'pieza'>;
type TrozoQueCambia = Trozo & Pick<Props, 'anterior'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

/** La marca del margen: dónde está el programa y qué líneas no salen por el bus. */
const MARCAS: Readonly<Record<ComoVa, string>> = {
  pendiente: '',
  'le toca': '▸',
  'a medias': '▸',
  hecha: '✓',
  'sin accesos': '✕',
  'no termina nunca': '∞',
};

/** En qué líneas está el programa, y no por delante ni por detrás. */
const AQUI: ReadonlySet<ComoVa> = new Set(['le toca', 'a medias', 'no termina nunca']);

/** Si algo se enciende o se apaga en este paso. Cambia al final, que es cuando llega lo que viaja. */
const cambio = (antes: boolean, ahora: boolean): 'enciende' | 'apaga' | undefined =>
  antes === ahora ? undefined : ahora ? 'enciende' : 'apaga';

/** Un texto corto que cambia al final del paso. Mientras, están los dos en el mismo sitio y se ve el de antes. */
function Relevo({ antes, ahora }: { readonly antes: string; readonly ahora: string }) {
  return (
    <span className="registro-relevo">
      {antes !== ahora && <i data-antes="">{antes}</i>}
      <i>{ahora}</i>
    </span>
  );
}

/** Con más líneas de las que caben, deja a la vista la que toca. Mueve la caja, y la página no. */
function useALaVista(lugar: number) {
  const caja = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const linea = caja.current?.children[lugar];
    if (caja.current === null || linea === undefined) return;
    const [ventana, suya] = [caja.current.getBoundingClientRect(), linea.getBoundingClientRect()];
    caja.current.scrollTop += Math.min(0, suya.top - ventana.top) + Math.max(0, suya.bottom - ventana.bottom);
  }, [lugar]);
  return caja;
}

function Programa({ estado, anterior, pieza }: TrozoQueCambia) {
  const lineas = estado.programa.map((sentencia, lugar) => ({
    sentencia,
    id: `programa/sentencia-${lugar + 1}`,
    antes: comoVaLaSentencia(anterior ?? estado, lugar),
    ahora: comoVaLaSentencia(estado, lugar),
  }));
  const caja = useALaVista(lineas.findIndex(({ ahora }) => AQUI.has(ahora)));
  return (
    <div className="registro-caja registro-programa" {...pieza('programa')}>
      <p className="registro-titulo">
        Programa <span>{estado.conVolatile ? 'con volatile' : 'sin volatile'}</span>
      </p>
      <div className="registro-lineas" ref={caja}>
        {lineas.map(({ sentencia, id, antes, ahora }) => (
          <div
            key={id}
            className="registro-linea"
            data-como={ahora}
            data-puesto={AQUI.has(ahora) ? '' : undefined}
            data-cambia={cambio(AQUI.has(antes), AQUI.has(ahora))}
            {...pieza(id)}
          >
            <Relevo antes={MARCAS[antes]} ahora={MARCAS[ahora]} />
            <code>{escribirSentencia(sentencia)}</code>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Los sitios de las copias están guardados desde el principio, y se llenan al leer. */
function Procesador({ estado, pieza }: Trozo) {
  return (
    <div className="registro-caja registro-procesador" {...pieza('procesador')}>
      <p className="registro-titulo">
        Procesador <span>copias</span>
      </p>
      <div className="registro-copias">
        {registrosQueLee(estado).map((registro) => {
          const valor = estado.copias[registro];
          return valor === undefined ? (
            // El valor que falta ya tiene su sitio: con él, el registro se parte en dos renglones donde no caben juntos.
            <span key={registro} className="registro-hueco">
              {registro} <b>{loQueVale(registro, 0)}</b>
            </span>
          ) : (
            <span
              key={registro}
              className="registro-copia"
              {...pieza(`procesador/${piezaDelRegistro(registro)}`)}
            >
              {registro} <b data-valor>{loQueVale(registro, valor)}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Una casilla del periférico. Llena es un 1. */
function Bit({
  clase,
  antes,
  ahora,
  suya,
}: {
  readonly clase: 'luz' | 'aviso';
  readonly antes: boolean;
  readonly ahora: boolean;
  readonly suya: AtributosDePieza;
}) {
  return (
    <span
      className="registro-bit"
      data-clase={clase}
      data-puesto={ahora ? '' : undefined}
      data-cambia={cambio(antes, ahora)}
      {...suya}
    >
      <Relevo antes={antes ? '1' : '0'} ahora={ahora ? '1' : '0'} />
    </span>
  );
}

/** Ocho bits, el 7 a la izquierda, como se escriben. */
function OchoBits({
  registro,
  clase,
  estado,
  anterior,
  pieza,
}: TrozoQueCambia & { readonly registro: Registro; readonly clase: 'luz' | 'aviso' }) {
  const id = piezaDelRegistro(registro);
  const [antes, ahora] = [loQueHay(anterior ?? estado, registro), loQueHay(estado, registro)];
  return (
    <div className="registro-de-bits" {...pieza(id)}>
      <span className="registro-nombre">{registro}</span>
      <span className="registro-bits">
        {BITS.toReversed().map((bit) => (
          <Bit
            key={bit}
            clase={clase}
            antes={(antes & (1 << bit)) !== 0}
            ahora={(ahora & (1 << bit)) !== 0}
            suya={pieza(`${id}/bit-${bit}`)}
          />
        ))}
      </span>
    </div>
  );
}

function Periferico({ estado, anterior, pieza }: TrozoQueCambia) {
  return (
    <div className="registro-caja registro-periferico" {...pieza('periferico')}>
      <p className="registro-titulo">
        Periférico <span>bit 7 … bit 0</span>
      </p>
      <OchoBits registro="LUCES" clase="luz" estado={estado} anterior={anterior} pieza={pieza} />
      <OchoBits registro="AVISOS" clase="aviso" estado={estado} anterior={anterior} pieza={pieza} />
      <div className="registro-sueltos">
        <span className="registro-suelto" {...pieza('poner')}>
          <span className="registro-nombre">PONER</span>
          <b>{loQueVale('PONER', 0)}</b>
        </span>
        <span className="registro-suelto" {...pieza('estado')}>
          <span className="registro-nombre">ESTADO</span>
          <Bit
            clase="aviso"
            antes={(anterior ?? estado).hayLetra}
            ahora={estado.hayLetra}
            suya={pieza('estado/bit-0')}
          />
        </span>
        <span className="registro-suelto" {...pieza('dato')}>
          <span className="registro-nombre">DATO</span>
          <b data-valor>{loQueVale('DATO', estado.letra)}</b>
        </span>
      </div>
    </div>
  );
}

const escribirAcceso = ({ hace, registro, valor, veces, pisa }: Acceso): string =>
  `${hace === 'leer' ? '↑' : '↓'} ${registro} ${loQueVale(registro, valor)}${
    veces > 1 ? ` ×${veces}` : ''
  }${pisa === 0 ? '' : ' y pisa'}`;

/** Los que caben en un renglón, contando con que el último ocupa cuatro casillas: a media página y en la ancha. */
const EN_UN_RENGLON = { estrecha: 6, ancha: 15 } as const;

/** El último acceso va escrito entero, y los anteriores se quedan en una casilla. En papel van todos enteros. */
function Bus({ estado, medio, pieza }: Trozo & Pick<Props, 'medio'>) {
  const previstos = casillasDelBus(estado);
  const renglones: Medidas = {
    '--renglones': Math.max(1, Math.ceil(previstos / EN_UN_RENGLON.estrecha)),
    '--renglones-ancha': Math.max(1, Math.ceil(previstos / EN_UN_RENGLON.ancha)),
  };
  return (
    <div className="registro-caja registro-bus" {...pieza('bus')}>
      <p className="registro-titulo">
        Bus <span>↑ lee ↓ escribe</span>
      </p>
      <div className="registro-tira" style={renglones}>
        {estado.bus.map((acceso, lugar) => {
          const id = `bus/acceso-${lugar + 1}`;
          const entero = medio === 'papel' || lugar === estado.bus.length - 1;
          return (
            <span
              key={id}
              className="registro-acceso"
              data-entero={entero ? '' : undefined}
              data-pisa={acceso.pisa === 0 ? undefined : ''}
              {...pieza(id)}
            >
              {entero ? escribirAcceso(acceso) : enLetraYFlecha(acceso)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Fuera({ estado, configuracion, pieza }: Trozo & Pick<Props, 'configuracion'>) {
  return (
    <div className="registro-caja registro-fuera" {...pieza('fuera')}>
      <p className="registro-titulo">Fuera</p>
      <div className="registro-sucesos">
        {loDeFuera(estado, configuracion).map(({ id, que, porLlegar }) => (
          <span
            key={id}
            className="registro-suceso"
            data-ocurrido={porLlegar ? undefined : ''}
            {...(porLlegar && pieza(id))}
          >
            {que}
          </span>
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, anterior, paso, configuracion, medio, pieza }: Props) {
  const medidas: Medidas = { '--este-paso': paso };
  return (
    <div className="registro banco__desliza" style={medidas}>
      <Programa estado={estado} anterior={anterior} pieza={pieza} />
      <Procesador estado={estado} pieza={pieza} />
      <Bus estado={estado} medio={medio} pieza={pieza} />
      <Periferico estado={estado} anterior={anterior} pieza={pieza} />
      <Fuera estado={estado} configuracion={configuracion} pieza={pieza} />
    </div>
  );
}

const CUANDO: Readonly<Record<Externo['tipo'], string>> = {
  avisa: 'Cuándo cambia la pata',
  letra: 'Cuándo llega la letra',
  enciende: 'Cuándo entra la otra parte',
};

/** Cuántos accesos hace el programa antes de que ocurra algo de fuera. */
const cuando = (tipo: Externo['tipo']): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: `cuando-${tipo}`,
  rotulo: CUANDO[tipo],
  minimo: 0,
  maximo: 12,
  escribir: (tras) => (tras === 0 ? 'al empezar' : `tras ${tras} ${tras === 1 ? 'acceso' : 'accesos'}`),
  leer: ({ fuera }) => fuera.find(({ suceso }) => suceso.tipo === tipo)?.tras ?? 0,
  poner: (configuracion, tras) => ({
    ...configuracion,
    fuera: configuracion.fuera.map((previsto) =>
      previsto.suceso.tipo === tipo ? { ...previsto, tras } : previsto,
    ),
  }),
});

export default registrarVista(mesaDelRegistro, {
  Vista,
  altoFijo: true,
  viajes,
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa',
      ayuda: 'Una sentencia por renglón, con los registros LUCES, PONER, AVISOS, ESTADO y DATO.',
      renglones: MAXIMO_DE_SENTENCIAS,
      leer: ({ programa }) => programa.map(escribirSentencia).join('\n'),
      poner: (configuracion, escrito) => {
        const leido = interpretar(escrito);
        return 'error' in leido ? leido : { ...configuracion, programa: leido.programa };
      },
    },
    {
      clase: 'activar',
      id: 'volatile',
      rotulo: 'Con volatile',
      ayuda: 'Si los registros están declarados con esa palabra.',
      leer: ({ conVolatile }) => conVolatile,
      poner: (configuracion, conVolatile) => ({ ...configuracion, conVolatile }),
    },
    cuando('avisa'),
    cuando('letra'),
    cuando('enciende'),
  ],
});
