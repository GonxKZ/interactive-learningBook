/**
 * Una cinta con los bytes del archivo, entre dos reglas. La de encima es la de quien lo escribió, y las marcas dicen dónde
 * acaba cada campo suyo. La de debajo es la de quien lo lee. Los bytes son los mismos para los dos, así que cuando las
 * marcas no casan se ve qué trozo toma cada uno por otra cosa.
 *
 * Cada flecha va del byte de menos peso al de más. En las máquinas que guardan los números al revés, va al revés.
 */
import {
  dispuesta,
  idDeTramo,
  leidaEnOtraMaquina,
  ordenDe,
} from '#dominio/instrumentos/ins-leida-en-otra-maquina/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-leida-en-otra-maquina/instrumento.ts';
import { decir, MAQUINAS, PUNTO } from '#dominio/instrumentos/ins-leida-en-otra-maquina/maquinas.ts';
import type { IdMaquina, Tramo } from '#dominio/instrumentos/ins-leida-en-otra-maquina/maquinas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { dejaSitio, dondeSeEscribe, partesDe, POR_RENGLON } from './reglas.ts';

type Props = PropsDeVista<typeof leidaEnOtraMaquina>;
type Quien = 'escribe' | 'lee';

/** Los que llega a ocupar en cualquier máquina. Se guardan siempre, porque se puede cambiar de máquina a medias. */
const RENGLONES = 3;

const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');
/** Los valores vienen con las comillas del código de Markdown, y aquí van en su letra. */
const sinComillas = (texto: string): string => texto.replaceAll('`', '');
const contiene = ({ desde, bytes }: Tramo, lugar: number): boolean => lugar >= desde && lugar < desde + bytes;

/** El tramo que se escribe o se lee en este paso. */
const enEstePaso = ({ sucesos }: Pick<Props, 'sucesos'>, quien: Quien): Tramo | undefined =>
  sucesos.flatMap((suceso) => (suceso.tipo === quien ? [suceso.tramo] : []))[0];

// — La cinta —————————————————————————————————————————————————————————————————————————————————————

/**
 * El papel del archivo, con un trozo por renglón, y los bytes que ya tiene. Los trozos salen de un lomo, que dice en qué
 * byte empieza cada uno: al tocarlo se señala el archivo entero.
 */
function Archivo({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const { tramos, bytes: largo } = dispuesta(estado, estado.escribe);
  const nuevo = enEstePaso({ sucesos }, 'escribe');
  const empiezaUno = new Set(tramos.map(({ desde }) => desde));
  const renglones = Array.from({ length: Math.ceil(largo / POR_RENGLON) }, (_, renglon) => renglon);
  const lomo: Medidas = { '--ultimo': renglones.length - 1 };
  return (
    <>
      <div className="leida__archivo" style={lomo} {...pieza('archivo')}>
        {renglones.map((renglon) => {
          const medidas: Medidas = { '--renglon': renglon };
          return (
            <span key={renglon} style={medidas}>
              {renglon * POR_RENGLON}
            </span>
          );
        })}
        <b>archivo</b>
      </div>
      {renglones.map((renglon) => {
        const casillas = Math.min(POR_RENGLON, largo - renglon * POR_RENGLON);
        const medidas: Medidas = { '--renglon': renglon, '--hasta': casillas };
        return <i key={renglon} className="leida__papel" style={medidas} aria-hidden />;
      })}
      {estado.archivo.map((byte, lugar) => {
        const suyo = tramos.find((tramo) => contiene(tramo, lugar));
        const medidas: Medidas = {
          '--renglon': Math.floor(lugar / POR_RENGLON),
          '--casilla': lugar % POR_RENGLON,
        };
        return (
          <span
            key={lugar}
            className="leida__byte"
            data-relleno={suyo?.miembro === null ? '' : undefined}
            data-empieza={empiezaUno.has(lugar) ? '' : undefined}
            data-nuevo={nuevo !== undefined && contiene(nuevo, lugar) ? '' : undefined}
            data-ultimo={lugar % POR_RENGLON === POR_RENGLON - 1 || lugar === largo - 1 ? '' : undefined}
            style={medidas}
            {...pieza(`archivo/byte-${lugar}`)}
          >
            <b data-valor>{enHexadecimal(byte)}</b>
          </span>
        );
      })}
    </>
  );
}

// — Las reglas ———————————————————————————————————————————————————————————————————————————————————

interface Rotulo {
  readonly nombre: string;
  readonly valor: string | null;
  readonly como?: 'bien' | 'mal' | 'sin-leer';
}

function rotuloDe(estado: Estado, quien: Quien, { miembro }: Tramo): Rotulo {
  if (miembro === null) return { nombre: 'relleno', valor: null };
  if (quien === 'escribe') return { nombre: miembro, valor: sinComillas(decir(PUNTO[miembro])) };
  const lectura = estado.lecturas.find((hecha) => hecha.miembro === miembro);
  if (lectura === undefined) return { nombre: miembro, valor: '?', como: 'sin-leer' };
  return {
    nombre: miembro,
    valor: lectura.valor === null ? 'no hay' : sinComillas(decir(lectura.valor)),
    como: lectura.bien ? 'bien' : 'mal',
  };
}

const Senal = ({ de }: { readonly de: 'bien' | 'mal' }) => (
  <svg className="leida__senal" viewBox="0 0 10 10" aria-hidden="true">
    <path d={de === 'bien' ? 'M1.5 5.5L4 8L8.5 2' : 'M2 2L8 8M8 2L2 8'} />
  </svg>
);

/** Se toca en la caja de su nombre. Las rayas salen de ella, y así un campo partido no tapa lo que hay en medio. */
function TramoDeRegla({
  estado,
  quien,
  tramo,
  activo,
  cede,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly quien: Quien;
  readonly tramo: Tramo;
  readonly activo: boolean;
  readonly cede: boolean;
}) {
  const partes = partesDe(tramo);
  const escrita = partes[dondeSeEscribe(partes)];
  if (escrita === undefined) return null;
  const { nombre, valor, como } = rotuloDe(estado, quien, tramo);
  const delReves = ordenDe(estado, estado[quien]) === 'grande';
  // La punta va en el byte de más peso, que está al final o al principio.
  const conPunta = tramo.miembro === null || tramo.bytes === 1 ? -1 : delReves ? 0 : partes.length - 1;
  const caja: Medidas = {
    '--renglon': escrita.renglon,
    '--casilla': escrita.desde,
    '--hasta': escrita.hasta + 1,
  };
  return (
    <span
      className="leida__tramo"
      data-quien={quien}
      data-cede={cede ? '' : undefined}
      data-solo={tramo.bytes === 1 ? '' : undefined}
      data-relleno={tramo.miembro === null ? '' : undefined}
      data-activo={activo ? '' : undefined}
      data-como={como}
      style={caja}
      {...pieza(idDeTramo(quien, tramo))}
    >
      {partes.map(({ renglon, desde, hasta }, cual) => {
        const medidas: Medidas = {
          '--a-renglones': renglon - escrita.renglon,
          '--a-casillas': desde - escrita.desde,
          '--casillas': hasta - desde + 1,
        };
        return (
          <i
            key={renglon}
            className="leida__parte"
            data-punta={cual === conPunta ? (delReves ? 'principio' : 'final') : undefined}
            data-abre={cual === 0 ? '' : undefined}
            data-cierra={cual === partes.length - 1 ? '' : undefined}
            style={medidas}
          />
        );
      })}
      <span className="leida__rotulo">
        {(como === 'bien' || como === 'mal') && <Senal de={como} />}
        {nombre}
        {valor !== null && (
          <>
            {' '}
            <b data-valor>{valor}</b>
          </>
        )}
      </span>
    </span>
  );
}

const Regla = ({
  estado,
  sucesos,
  quien,
  pieza,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza'> & { readonly quien: Quien }) => {
  const ahora = enEstePaso({ sucesos }, quien);
  const { tramos } = dispuesta(estado, estado[quien]);
  return tramos.map((tramo) => (
    <TramoDeRegla
      key={tramo.desde}
      estado={estado}
      quien={quien}
      tramo={tramo}
      activo={tramo.desde === ahora?.desde}
      cede={dejaSitio(tramos, tramo)}
      pieza={pieza}
    />
  ));
};

/** Los bytes que está leyendo, enmarcados: son los que caen encima de su tramo. */
function Ventana({ sucesos }: Pick<Props, 'sucesos'>) {
  const tramo = enEstePaso({ sucesos }, 'lee');
  if (tramo === undefined) return null;
  return partesDe(tramo).map(({ renglon, desde, hasta }, cual, partes) => {
    const medidas: Medidas = { '--renglon': renglon, '--casilla': desde, '--hasta': hasta + 1 };
    return (
      <i
        key={renglon}
        className="leida__ventana"
        data-abre={cual === 0 ? '' : undefined}
        data-cierra={cual === partes.length - 1 ? '' : undefined}
        style={medidas}
        aria-hidden
      />
    );
  });
}

// — Los dos programas ————————————————————————————————————————————————————————————————————————————

const LAS_CUATRO: readonly IdMaquina[] = ['x86-64', 'aarch64', 'i386', 's390x'];

const NombreDelPrograma = ({
  estado,
  quien,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly quien: Quien }) => (
  <p className="leida__programa">
    <span {...pieza(quien)}>
      {quien === 'escribe' ? 'Escribe' : 'Lee'}{' '}
      <b data-valor>
        {MAQUINAS[estado[quien]].nombre}, {dispuesta(estado, estado[quien]).bytes} bytes
      </b>
    </span>
  </p>
);

/** Con quien lee, los botones para que el mismo archivo lo lea otra máquina. */
function OtraMaquina({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  if (actuar === null) return null;
  return (
    <div className="leida__maquinas" role="group" aria-label="Leer el archivo en otra máquina">
      {LAS_CUATRO.map((maquina) => (
        <button
          key={maquina}
          type="button"
          aria-pressed={maquina === estado.lee}
          aria-label={`Leer el archivo en ${MAQUINAS[maquina].nombre}`}
          onClick={() => {
            actuar({ tipo: 'leer-con', maquina });
          }}
        >
          {MAQUINAS[maquina].nombre}
        </button>
      ))}
    </div>
  );
}

function Vista(props: Props) {
  const { estado, sucesos, paso, escena, medio, actuar, pieza } = props;
  const renglones: Medidas = { '--renglones-de-cinta': RENGLONES };
  return (
    <Dibujo paso={paso} mira="[data-activo]">
      <div className="leida" style={renglones}>
        <NombreDelPrograma estado={estado} quien="escribe" pieza={pieza} />
        <div className="leida__reglas">
          <Archivo estado={estado} sucesos={sucesos} pieza={pieza} />
          <Regla estado={estado} sucesos={sucesos} quien="escribe" pieza={pieza} />
          <Regla estado={estado} sucesos={sucesos} quien="lee" pieza={pieza} />
          <Ventana sucesos={sucesos} />
        </div>
        <NombreDelPrograma estado={estado} quien="lee" pieza={pieza} />
        {escena === 'libre' && medio === 'pantalla' && <OtraMaquina estado={estado} actuar={actuar} />}
      </div>
      <p className="leida__leyenda">Cada flecha va del byte de menos peso al de más.</p>
    </Dibujo>
  );
}

// — Lo que viaja —————————————————————————————————————————————————————————————————————————————————

function viajes({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'escribe') {
      const { miembro, desde } = suceso.tramo;
      const que = miembro === null ? 'relleno' : sinComillas(decir(PUNTO[miembro]));
      return [{ desde: idDeTramo('escribe', suceso.tramo), hacia: `archivo/byte-${desde}`, que }];
    }
    if (suceso.tipo !== 'lee' || suceso.lectura.valor === null) return [];
    const { tramo, lectura } = suceso;
    return [
      {
        desde: `archivo/byte-${tramo.desde}`,
        hacia: idDeTramo('lee', tramo),
        que: sinComillas(decir(lectura.valor ?? PUNTO[lectura.miembro])),
      },
    ];
  });
}

const esMaquina = (valor: string): valor is IdMaquina => LAS_CUATRO.some((maquina) => maquina === valor);

export default registrarVista(leidaEnOtraMaquina, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'escribe',
      rotulo: 'La máquina que escribe',
      opciones: LAS_CUATRO.map((maquina) => ({ valor: maquina, rotulo: MAQUINAS[maquina].nombre })),
      leer: ({ escribe }) => escribe,
      poner: (configuracion, valor) =>
        esMaquina(valor) ? { ...configuracion, escribe: valor } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'Cómo se guarda',
      opciones: [
        { valor: 'volcada', rotulo: 'La `struct` entera' },
        { valor: 'campo-a-campo', rotulo: 'Campo a campo, en un formato acordado' },
      ],
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => {
        const manera: Configuracion['manera'] = valor === 'campo-a-campo' ? valor : 'volcada';
        return { ...configuracion, manera };
      },
    },
  ],
});
