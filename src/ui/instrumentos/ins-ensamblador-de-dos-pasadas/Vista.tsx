/**
 * Un ensamblador que lee dos veces la misma hoja. A la izquierda va el texto, en medio el fichero de los nombres y a la
 * derecha los números. En la primera pasada cada etiqueta deja en el fichero la celda en la que cae. En la segunda cada
 * orden la recoge de allí para hacer su número. Si se carga en otro sitio, los hilos siguen hasta la memoria.
 */
import { CELDAS, desensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { leerLinea } from '#dominio/instrumentos/ins-ensamblador-de-dos-pasadas/ensamblador.ts';
import { mesaDelEnsamblador } from '#dominio/instrumentos/ins-ensamblador-de-dos-pasadas/instrumento.ts';
import type { Accion, Estado, Fase } from '#dominio/instrumentos/ins-ensamblador-de-dos-pasadas/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { letrasDe, loMasLargo } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import { leerPrograma } from './leer.ts';

type Props = PropsDeVista<typeof mesaDelEnsamblador>;
type Suceso = Props['sucesos'][number];

/** Lo que se acaba de hacer: en qué pasada y con qué línea. */
interface Hecho {
  readonly fase: Fase;
  readonly linea: number;
}
type Parte = Pick<Props, 'estado' | 'pieza' | 'relacion'> & { readonly hecho: Hecho | null };

function loHecho({ estado, sucesos: [suceso] }: Pick<Props, 'estado' | 'sucesos'>): Hecho | null {
  switch (suceso?.tipo) {
    case 'apunta':
    case 'pasa':
      return { fase: 'primera', linea: suceso.linea };
    case 'traduce':
      return { fase: 'segunda', linea: suceso.linea };
    case 'carga':
      return { fase: 'carga', linea: suceso.celda - suceso.base };
    case 'falla':
      return { fase: estado.fase, linea: suceso.linea };
    case 'cambia-el-texto':
    case 'no-hay-linea':
    case 'ya-esta':
    case undefined:
      return null;
  }
}

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);
const nombreEn = (texto: string): string | null => leerLinea(texto)?.nombre ?? null;

/** Las etiquetas que van a salir, estén ya en el fichero o no: a cada una se le guarda su sitio. */
const etiquetasDe = (lineas: readonly string[]): readonly string[] => [
  ...new Set(lineas.flatMap((texto) => leerLinea(texto)?.etiqueta ?? [])),
];

/** De un sitio a otro, saliendo y llegando de lado. */
const curva = (x: number, y: number, hastaX: number, hastaY: number): string => {
  const medio = (x + hastaX) / 2;
  return `M${x} ${y}C${medio} ${y} ${medio} ${hastaY} ${hastaX} ${hastaY}`;
};

/** Entre qué partes del hueco, por ciento, están las fichas. La hoja de estilos les da ese ancho. */
const FICHAS = { desde: 23, hasta: 77 } as const;

/** Los hilos entre el texto, las fichas y los números. Solo salen si hay ancho para las tres cosas. */
function Hilos({ estado, hecho, relacion }: Parte) {
  const { lineas, tabla, traducidas } = estado;
  const etiquetas = etiquetasDe(lineas);
  const alto = Math.max(1, lineas.length);
  const deLaLinea = (linea: number): number => linea + 0.5;
  const deLaFicha = (nombre: string): number =>
    ((etiquetas.indexOf(nombre) + 0.5) * alto) / Math.max(1, etiquetas.length);
  const enEste = (fase: Fase, linea: number): '' | undefined =>
    si(hecho?.fase === fase && hecho.linea === linea);
  return (
    <svg className="pasadas__hilos" viewBox={`0 0 100 ${alto}`} preserveAspectRatio="none" aria-hidden="true">
      {tabla.map(({ nombre, celda }) => (
        <path
          key={nombre}
          d={curva(0, deLaLinea(celda), FICHAS.desde, deLaFicha(nombre))}
          data-hilo="etiqueta"
          data-ahora={enEste('primera', celda)}
          {...relacion(`tabla/${nombre}`, `texto/linea-${celda}`)}
        />
      ))}
      {lineas.map((texto, linea) => {
        const nombre = nombreEn(texto);
        if (nombre === null || !tabla.some((simbolo) => simbolo.nombre === nombre)) return null;
        return (
          <path
            key={linea}
            d={curva(0, deLaLinea(linea), FICHAS.desde, deLaFicha(nombre))}
            data-hilo="uso"
            data-ahora={enEste('segunda', linea)}
            {...relacion(`texto/linea-${linea}`, `tabla/${nombre}`)}
          />
        );
      })}
      {traducidas.map(({ marca }, linea) => {
        const nombre = nombreEn(lineas[linea] ?? '');
        return marca && nombre !== null ? (
          <path
            key={linea}
            d={curva(FICHAS.hasta, deLaFicha(nombre), 100, deLaLinea(linea))}
            data-hilo="uso"
            data-ahora={enEste('segunda', linea)}
            {...relacion(`tabla/${nombre}`, `salida/numero-${linea}`)}
          />
        ) : (
          <path
            key={linea}
            d={`M0 ${deLaLinea(linea)}H100`}
            data-hilo="directo"
            data-ahora={enEste('segunda', linea)}
            {...relacion(`texto/linea-${linea}`, `salida/numero-${linea}`)}
          />
        );
      })}
    </svg>
  );
}

function Texto({ estado, hecho, pieza }: Parte) {
  const { lineas, tabla, fase, cursor, fallo } = estado;
  return lineas.map((texto, linea) => {
    const { etiqueta, que, nombre } = leerLinea(texto) ?? { etiqueta: null, que: texto, nombre: null };
    const medidas: Medidas = { '--linea': linea };
    return (
      <span
        key={linea}
        className="pasadas__linea"
        style={medidas}
        data-actual={si(hecho?.linea === linea && hecho.fase !== 'carga')}
        data-mal={si(fallo !== null && linea === cursor)}
        {...pieza(`texto/linea-${linea}`)}
      >
        <i>{fase !== 'primera' || linea < cursor ? linea : ''}</i>
        <code>
          <b>{etiqueta === null ? '' : `${etiqueta}:`}</b>
          <span data-valor>
            {que}
            {nombre !== null && ' '}
            {nombre !== null && <u data-falta={si(!tabla.some((uno) => uno.nombre === nombre))}>{nombre}</u>}
          </span>
        </code>
      </span>
    );
  });
}

/** La tabla de símbolos, como un fichero con una ficha por nombre. */
function Fichero({ estado, hecho, pieza }: Parte) {
  const { lineas, tabla } = estado;
  const suya = lineas[hecho?.linea ?? -1] ?? '';
  const enUso =
    hecho?.fase === 'primera' ? leerLinea(suya)?.etiqueta : hecho?.fase === 'segunda' ? nombreEn(suya) : null;
  return (
    <div className="pasadas__fichero">
      {etiquetasDe(lineas).map((nombre) => {
        const simbolo = tabla.find((conocido) => conocido.nombre === nombre);
        const medidas: Medidas = { '--letras': letrasDe(nombre) };
        return simbolo === undefined ? (
          <i key={nombre} className="formas-caja pasadas__ficha" data-marca="vacia" style={medidas} />
        ) : (
          <span
            key={nombre}
            className="formas-caja pasadas__ficha"
            data-marca={nombre === enUso ? 'usada' : undefined}
            style={medidas}
            {...pieza(`tabla/${nombre}`)}
          >
            <span>{nombre}</span>
            <b data-valor>{simbolo.celda}</b>
          </span>
        );
      })}
    </div>
  );
}

function Numeros({ estado, hecho, pieza }: Parte) {
  const { lineas, traducidas } = estado;
  return lineas.map((texto, linea) => {
    const medidas: Medidas = { '--linea': linea };
    const traducida = traducidas[linea];
    if (traducida === undefined)
      return <i key={linea} className="pasadas__numero" data-falta="" style={medidas} />;
    const { numero, marca } = traducida;
    return (
      <span
        key={linea}
        className="pasadas__numero"
        style={medidas}
        data-ahora={si(hecho?.linea === linea && hecho.fase !== 'primera')}
        {...pieza(`salida/numero-${linea}`)}
      >
        {typeof leerLinea(texto)?.que === 'string' && (
          <span className="pasadas__partes" aria-hidden="true">
            <i>{Math.trunc(numero / CELDAS)}</i>
            <i data-celda="">{numero % CELDAS}</i>
          </span>
        )}
        <b data-valor>{numero}</b>
        <small>{marca ? '*' : ''}</small>
      </span>
    );
  });
}

/** Lo que mide cada celda de la memoria, en `rem`. A las que se van a tocar se les da más alto. */
const ALTO = { delPrograma: 1.5, delResto: 1.0625 } as const;

/** Lo que va recto cada hilo antes de bajar, de cada cien. Encima lleva escrito lo que se le suma. */
const LLANO = 42;

/** La memoria entera, y los hilos por los que baja cada número. Los que llevan marca se corrigen por el camino. */
function Memoria({ estado, hecho, pieza, relacion }: Parte) {
  const { base, lineas, traducidas, cargadas, fase } = estado;
  if (base === null) return null;
  const altos = Array.from({ length: CELDAS }, (_, celda) =>
    celda >= base && celda < base + lineas.length ? ALTO.delPrograma : ALTO.delResto,
  );
  const hasta = (celda: number): number => altos.slice(0, celda).reduce((suma, alto) => suma + alto, 0);
  const total: Medidas = { '--total': `${hasta(CELDAS)}rem` };
  const enEsta = (celda: number): '' | undefined =>
    si(hecho?.fase === 'carga' && hecho.linea === celda - base);
  return (
    <>
      <div className="pasadas__bajada" style={total}>
        <svg viewBox={`0 0 100 ${hasta(CELDAS)}`} preserveAspectRatio="none" aria-hidden="true">
          {cargadas.map((_, linea) => {
            const sale = (linea + 0.5) * ALTO.delPrograma;
            const llega = hasta(base + linea) + ALTO.delPrograma / 2;
            return (
              <path
                key={linea}
                d={`M0 ${sale}H${LLANO}${curva(LLANO, sale, 100, llega)}`}
                data-hilo="carga"
                data-ahora={enEsta(base + linea)}
                {...relacion(`salida/numero-${linea}`, `memoria/celda-${base + linea}`)}
              />
            );
          })}
        </svg>
        {traducidas.map(({ marca }, linea) => {
          const medidas: Medidas = { '--linea': linea };
          return marca ? (
            <small key={linea} style={medidas}>
              +{base}
            </small>
          ) : null;
        })}
      </div>
      <div className="pasadas__memoria">
        <p className="formas__titulo pasadas__titulo" data-toca={si(fase === 'carga')}>
          Carga, <span {...pieza('memoria')}>la memoria</span>
        </p>
        <div className="pasadas__celdas">
          {altos.map((alto, celda) => {
            const medidas: Medidas = { '--alto': `${alto}rem` };
            const numero = cargadas[celda - base];
            return numero === undefined ? (
              <i key={celda} className="pasadas__celda" style={medidas}>
                <small>{celda}</small>
              </i>
            ) : (
              <span
                key={celda}
                className="pasadas__celda"
                style={medidas}
                data-ahora={enEsta(celda)}
                {...pieza(`memoria/celda-${celda}`)}
              >
                <small>{celda}</small>
                <b data-valor>{numero}</b>
                {traducidas[celda - base]?.marca === true && <em>{desensamblar(numero)}</em>}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
}

function Vista(props: Props) {
  const { estado, paso, pieza, relacion } = props;
  const { lineas, fase, base } = estado;
  const partes: Parte = { estado, pieza, relacion, hecho: loHecho(props) };
  const medidas: Medidas = {
    '--lineas': Math.max(1, lineas.length),
    // Al quitar o meter una línea, la hoja no cambia de alto.
    '--renglones': base === null ? Math.max(CELDAS, lineas.length) : Math.max(1, lineas.length),
    '--etiqueta': loMasLargo(etiquetasDe(lineas)) + 1,
  };
  return (
    <Dibujo paso={paso}>
      <Cede minimo={8}>
        <div className="pasadas" data-carga={si(base !== null)} style={medidas}>
          <div className="pasadas__hoja">
            <p className="formas__titulo pasadas__titulo" data-de="texto">
              <span {...pieza('texto')}>El texto</span>
            </p>
            <Texto {...partes} />
            <p className="formas__titulo pasadas__titulo" data-de="tabla" data-toca={si(fase === 'primera')}>
              1.ª pasada, <span {...pieza('tabla')}>los nombres</span>
            </p>
            <Hilos {...partes} />
            <Fichero {...partes} />
            <p className="formas__titulo pasadas__titulo" data-de="salida" data-toca={si(fase === 'segunda')}>
              2.ª pasada, <span {...pieza('salida')}>los números</span>
            </p>
            <Numeros {...partes} />
          </div>
          <Memoria {...partes} />
        </div>
      </Cede>
    </Dibujo>
  );
}

/** Lo que va de un sitio a otro: la celda a su ficha, de la ficha al número y el número a la memoria. */
function viajesDe(suceso: Suceso, { lineas }: Estado): readonly Viaje[] {
  switch (suceso.tipo) {
    case 'apunta': {
      const { nombre, celda } = suceso.simbolo;
      return [{ desde: `texto/linea-${suceso.linea}`, hacia: `tabla/${nombre}`, que: String(celda) }];
    }
    case 'traduce': {
      const { linea, traducida } = suceso;
      const nombre = nombreEn(lineas[linea] ?? '');
      const hacia = `salida/numero-${linea}` as const;
      return traducida.marca && nombre !== null
        ? [{ desde: `tabla/${nombre}`, hacia, que: String(traducida.numero % CELDAS) }]
        : [{ desde: `texto/linea-${linea}`, hacia, que: String(traducida.numero) }];
    }
    case 'carga': {
      const { celda, base, traducida } = suceso;
      const que = traducida.marca ? `${traducida.numero} + ${base}` : String(traducida.numero);
      return [{ desde: `salida/numero-${celda - base}`, hacia: `memoria/celda-${celda}`, que }];
    }
    case 'pasa':
    case 'falla':
    case 'cambia-el-texto':
    case 'no-hay-linea':
    case 'ya-esta':
      return [];
  }
}

/** Las dos órdenes que borran la suma antes de empezar. */
const BORRAR = ['LOAD cero', 'STORE suma'] as const;

export default registrarVista(mesaDelEnsamblador, {
  Vista,
  viajes: ({ sucesos, estado }) => sucesos.flatMap((suceso) => viajesDe(suceso, estado)),
  // Lo que se hizo a mano en el apartado de antes, línea a línea: meter dos órdenes delante, y quitarlas.
  acciones: ({ lineas }): readonly Accion[] => {
    if (!lineas.includes('suma: 0')) return [];
    const [primera, segunda] = lineas;
    if (primera === BORRAR[0] && segunda === BORRAR[1]) return [{ tipo: 'quita', linea: 0 }];
    return [{ tipo: 'inserta', linea: 0, texto: primera === BORRAR[1] ? BORRAR[0] : BORRAR[1] }];
  },
  ajustables: ['dos-pasadas', 'a-partir-de-otra-celda'],
  ajustes: [
    {
      id: 'programa',
      rotulo: 'El programa',
      ayuda: 'Una línea por celda. La etiqueta lleva dos puntos detrás.',
      clase: 'texto',
      renglones: 8,
      leer: ({ lineas }) => lineas.join('\n'),
      poner: (configuracion, valor) => {
        const leido = leerPrograma(valor);
        return 'error' in leido ? leido : { ...configuracion, ...leido };
      },
    },
    {
      id: 'base',
      rotulo: 'Se carga desde la celda',
      clase: 'numero',
      minimo: 0,
      maximo: CELDAS - 1,
      disponible: ({ base }) => base !== undefined,
      leer: ({ base = 0 }) => base,
      poner: (configuracion, base) => ({ ...configuracion, base }),
    },
  ],
});
