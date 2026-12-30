import type { CSSProperties, ReactNode } from 'react';
import { mesaDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/mesa.ts';
import { memoriaAlDia, NOMBRES_DE_PROTOCOLO } from '#dominio/laboratorios/lab02/coherencia/piezas.ts';
import {
  AJENOS,
  estaSola,
  estadosDe,
  filaDe,
  PROPIOS,
  PROTOCOLOS,
  sePuedeLeer,
} from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import type {
  CasillaAjena,
  CasillaPropia,
  EstadoDeCopia,
} from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import type { Dato, LineaDeMemoria } from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  anchoDeHoja,
  aQueNucleo,
  carrilesDe,
  casillasDe,
  hiloDe,
  llegadasDe,
  sinUsar,
  tendidosDe,
  vaApilada,
  viajesDe,
} from './geometria.ts';
import type { Tendido } from './geometria.ts';
import {
  COLOCACIONES,
  colocacionDe,
  colocar,
  escribirPaso,
  escribirProgramas,
  leerProgramas,
} from './programas-escritos.ts';

type Props = PropsDeVista<typeof mesaDeCoherencia>;
type Tocar = (id: string) => Partial<AtributosDePieza>;
type ParaDibujar = Pick<Props, 'estado' | 'anterior' | 'pieza'>;
type Quieto = Pick<Props, 'estado'> & { readonly pieza: Tocar };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

/** Cuándo cambia lo que no espera a ningún mensaje, y cuándo acaba de llegar todo. */
const A_MEDIAS = 0.5;
const AL_FINAL = 0.95;

/** Lo que se dibuja sin que se pueda tocar. */
const INERTE: Tocar = () => ({});

/**
 * Lo que había, encima de lo que hay, hasta que llega lo que viaja. A medio paso una caché tiene que enseñar todavía
 * lo suyo: el mensaje va de camino.
 */
const Antes = ({ hasta, children }: { readonly hasta: number; readonly children: ReactNode }) => (
  <div className="coh-antes" style={con({ '--hasta': hasta })} aria-hidden>
    {children}
  </div>
);

/** Las casillas de una línea, con su número o, si no se sabe, en blanco. */
function Casillas({
  estado,
  pieza,
  id,
  linea,
  datos,
  viejas,
}: Quieto & {
  readonly id: string;
  readonly linea: number;
  readonly datos: readonly Dato[];
  /** Si el número que se ve ya no es el último que se ha escrito. */
  readonly viejas: (variable: number, sitio: number) => boolean;
}) {
  const casillas = casillasDe(estado.configuracion, linea);
  const huecos = sinUsar(casillas);
  return (
    <span className="coh-casillas">
      {casillas.map(({ variable, sitio, nombre }) => (
        <span
          key={variable}
          className="coh-dato"
          data-vieja={viejas(variable, sitio) ? '' : undefined}
          {...pieza(`${id}/dato-${variable}`)}
        >
          <i>{nombre}</i> {/* Lo que se ve de antes no es un dato: no espera a que llegue nada. */}
          <b data-valor={pieza === INERTE ? undefined : ''}>{numeroEscrito(datos[sitio]?.valor ?? 0)}</b>
        </span>
      ))}
      {huecos > 0 && (
        <span className="coh-resto" style={con({ '--huecos': huecos })} {...pieza(`${id}/resto`)} />
      )}
    </span>
  );
}

/** El lápiz: solo lo lleva la copia que es única, y sin él no se escribe. */
const Lapiz = () => (
  <svg className="coh-lapiz" viewBox="0 0 26 8" aria-hidden focusable="false">
    <path className="coh-lapiz__madera" d="M1 4 7 1.5V6.5Z" />
    <path className="coh-lapiz__cuerpo" d="M7 1.5H22V6.5H7Z" />
    <path className="coh-lapiz__goma" d="M22 1.5H25V6.5H22Z" />
    <path className="coh-lapiz__punta" d="M1 4 3 3.2V4.8Z" />
  </svg>
);

/** La copia de una línea: la hoja con su letra, sus casillas, el lápiz y la esquina doblada. */
function LaHoja({
  estado,
  pieza,
  nucleo,
  linea,
  deCamino = null,
  children,
}: Quieto & {
  readonly nucleo: number;
  readonly linea: number;
  /** Los datos que lleva, si va dentro de un mensaje. */
  readonly deCamino?: readonly Dato[] | null;
  readonly children?: ReactNode;
}) {
  const id = `nucleo-${nucleo}/linea-${linea}`;
  const copia = estado.sistema.copias[nucleo]?.[linea];
  if (copia === undefined) return null;
  const vale = deCamino !== null || sePuedeLeer(copia.estado);
  const datos = deCamino ?? copia.datos;
  const atrasada = vale && deCamino === null && !memoriaAlDia(estado, linea) && copia.estado !== 'S';
  return (
    <div
      className="coh-hoja"
      data-estado={deCamino === null ? copia.estado : undefined}
      data-vacia={datos === null ? '' : undefined}
      data-caducada={!vale && datos !== null ? '' : undefined}
      data-atrasa={atrasada ? '' : undefined}
      data-de-camino={deCamino === null ? undefined : ''}
      {...pieza(id)}
    >
      <span className="coh-letra">{deCamino === null ? copia.estado : ''}</span>
      {datos === null ? (
        <span className="coh-casillas coh-casillas--sin-copia" />
      ) : (
        <Casillas estado={estado} pieza={pieza} id={id} linea={linea} datos={datos} viejas={() => !vale} />
      )}
      {deCamino === null && estaSola(copia.estado) && <Lapiz />}
      {children}
    </div>
  );
}

/** Las líneas que van dentro de un mensaje hacia un núcleo, o que acaban de salir de él. */
const enVueloDe = ({ sistema }: Props['estado'], nucleo: number): ReadonlySet<number> =>
  new Set(
    sistema.mensajes.flatMap((mensaje) => {
      const quien =
        mensaje.clase === 'Datos' ? aQueNucleo(mensaje) : mensaje.datos === null ? null : mensaje.de;
      return quien === nucleo ? [mensaje.linea] : [];
    }),
  );

/** Una hoja en la bandeja de su núcleo. Si este paso la cambia, se ve la de antes hasta que llega el mensaje. */
function Hoja({
  estado,
  anterior,
  pieza,
  nucleo,
  linea,
  hasta,
}: ParaDibujar & { readonly nucleo: number; readonly linea: number; readonly hasta: number }) {
  const [copia, antes] = [estado, anterior].map((uno) => uno?.sistema.copias[nucleo]?.[linea]);
  const cambia =
    anterior !== null &&
    (copia?.estado !== antes?.estado || copia?.datos !== antes?.datos) &&
    // Si venía dentro de un mensaje, es ella la que se mueve.
    !enVueloDe(anterior, nucleo).has(linea);
  return (
    <LaHoja estado={estado} pieza={pieza} nucleo={nucleo} linea={linea}>
      {cambia && (
        <Antes hasta={hasta}>
          <LaHoja estado={anterior} pieza={INERTE} nucleo={nucleo} linea={linea} />
        </Antes>
      )}
    </LaHoja>
  );
}

function Programa({
  configuracion,
  pieza,
  nucleo,
  hechas,
  enMarcha,
}: Pick<Props, 'configuracion'> & {
  readonly pieza: Tocar;
  readonly nucleo: number;
  readonly hechas: number;
  readonly enMarcha: boolean;
}) {
  const programa = configuracion.programas[nucleo] ?? [];
  if (programa.length === 0) return <p className="coh-programa coh-programa--vacio">no hace nada</p>;
  return (
    <div {...pieza(`nucleo-${nucleo}/programa`)}>
      <ol className="coh-programa">
        {programa.map((operacion, lugar) => (
          <li key={lugar}>
            <span
              data-hecha={lugar < hechas ? '' : undefined}
              data-ahora={lugar === hechas - 1 && enMarcha ? '' : undefined}
              {...pieza(`nucleo-${nucleo}/programa/${lugar}`)}
            >
              {escribirPaso(configuracion, operacion)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** El número del núcleo, lo último que ha leído y su programa, con el paso en el que está. */
function Cabeza({
  estado,
  pieza,
  nucleo,
  hechas,
  enMarcha,
}: Quieto & { readonly nucleo: number; readonly hechas: number; readonly enMarcha: boolean }) {
  const ultimo = estado.leido[nucleo] ?? null;
  return (
    <div className="coh-cabeza">
      <p className="coh-nombre">
        <span>Núcleo {nucleo}</span>
        <span className="coh-registro">
          r <b>{ultimo === null ? '–' : numeroEscrito(ultimo.dato.valor)}</b>
        </span>
      </p>
      <Programa
        configuracion={estado.configuracion}
        pieza={pieza}
        nucleo={nucleo}
        hechas={hechas}
        enMarcha={enMarcha}
      />
    </div>
  );
}

function Nucleo({
  estado,
  anterior,
  pieza,
  nucleo,
  llegadas,
}: ParaDibujar & { readonly nucleo: number; readonly llegadas: ReadonlyMap<string, number> }) {
  const { configuracion, sistema, empezadas } = estado;
  const espera = sistema.enCurso?.nucleo === nucleo;
  const hechas = empezadas[nucleo] ?? 0;
  // Acaba en este paso: hasta que no llega la línea, sigue esperando y no ha leído nada.
  const acaba =
    anterior !== null &&
    !espera &&
    (anterior.sistema.enCurso?.nucleo === nucleo || anterior.empezadas[nucleo] !== hechas);
  const enVuelo = enVueloDe(estado, nucleo);
  return (
    <div className="coh-nucleo" data-espera={espera ? '' : undefined} {...pieza(`nucleo-${nucleo}`)}>
      <Cabeza estado={estado} pieza={pieza} nucleo={nucleo} hechas={hechas} enMarcha={espera} />
      {acaba && (
        <Antes hasta={AL_FINAL}>
          <Cabeza estado={anterior} pieza={INERTE} nucleo={nucleo} hechas={hechas} enMarcha />
          <span className="coh-espera">espera</span>
        </Antes>
      )}
      {espera && <span className="coh-espera">espera</span>}
      <div className="coh-bandeja">
        {sistema.memoria.map((_, linea) =>
          enVuelo.has(linea) ? (
            <span key={linea} className="coh-hueco" />
          ) : (
            <Hoja
              key={linea}
              estado={estado}
              anterior={anterior}
              pieza={pieza}
              nucleo={nucleo}
              linea={linea}
              hasta={llegadas.get(`nucleo-${nucleo}/linea-${linea}`) ?? A_MEDIAS}
            />
          ),
        )}
      </div>
      {configuracion.protocolo === 'directorio' ? null : <span className="coh-anilla" />}
    </div>
  );
}

/** Un mensaje colgado del bus: su hilo, a quién va y el volante, que lleva la línea dentro si la lleva. */
function Volante({
  estado,
  anterior,
  pieza,
  relacion,
  tendido,
}: ParaDibujar & Pick<Props, 'relacion'> & { readonly tendido: Tendido }) {
  const { mensaje, alto, sale, llegan } = tendido;
  const { numero, clase, de, linea, datos, exclusiva, acuses } = mensaje;
  const id = `mensaje-${numero}`;
  const nuevo = anterior !== null && !anterior.sistema.mensajes.some((otro) => otro.numero === numero);
  const suya = clase === 'Datos' ? aQueNucleo(mensaje) : de === 'memoria' ? null : de;
  return (
    <>
      <svg
        className="coh-hilo"
        data-nuevo={nuevo ? '' : undefined}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
        focusable="false"
      >
        <path d={hiloDe(tendido)} />
      </svg>
      {llegan.map(({ lugar, x }) => (
        <span
          key={lugar}
          className="coh-punta"
          data-va={lugar === 'memoria' ? 'abajo' : 'arriba'}
          data-nuevo={nuevo ? '' : undefined}
          style={con({ '--x': `${x}%` })}
          {...relacion(id, lugar === 'memoria' ? 'memoria' : `nucleo-${lugar}`)}
        />
      ))}
      <div
        className="coh-volante"
        style={con({ '--x': `${sale}%`, '--corre': `${-sale}%`, '--y': `${alto}%` })}
        {...pieza(id)}
      >
        <span className="coh-clase">
          {clase}
          {exclusiva && ' (única)'}
          {acuses > 0 && ` y ${acuses} ${acuses === 1 ? 'acuse' : 'acuses'}`}
        </span>
        {datos !== null &&
          (suya === null ? (
            <Casillas
              estado={estado}
              pieza={pieza}
              id={id}
              linea={linea}
              datos={datos}
              viejas={() => false}
            />
          ) : (
            <LaHoja estado={estado} pieza={pieza} nucleo={suya} linea={linea} deCamino={datos} />
          ))}
      </div>
    </>
  );
}

function Red({ estado, anterior, pieza, relacion }: ParaDibujar & Pick<Props, 'relacion'>) {
  const { configuracion } = estado;
  const tendidos = tendidosDe(estado);
  const directorio = configuracion.protocolo === 'directorio';
  return (
    <div
      className="coh-red"
      data-directorio={directorio ? '' : undefined}
      style={con({ '--carriles': carrilesDe(configuracion) })}
      {...pieza('red')}
    >
      <span className="coh-red__nombre">{directorio ? 'red' : 'bus'}</span>
      {!directorio && <span className="coh-cordon" />}
      {tendidos.map((tendido) => (
        <Volante
          key={tendido.mensaje.numero}
          estado={estado}
          anterior={anterior}
          pieza={pieza}
          relacion={relacion}
          tendido={tendido}
        />
      ))}
    </div>
  );
}

const APUNTE: Readonly<Record<LineaDeMemoria['apunte'], string>> = {
  nadie: 'sin repartir',
  repartida: 'repartida',
  'con-dueno': 'con dueño',
};

/** Lo que sabe la memoria de una línea: con directorio, quién la tiene; por el bus, solo si está repartida. */
function Apunte({ estado, linea }: { readonly estado: Props['estado']; readonly linea: LineaDeMemoria }) {
  if (estado.configuracion.protocolo !== 'directorio') {
    return <span className="coh-apunte">{APUNTE[linea.apunte]}</span>;
  }
  return (
    <span className="coh-apunte coh-muescas">
      {estado.sistema.copias.map((_, nucleo) => (
        <i
          key={nucleo}
          data-dueno={linea.dueno === nucleo ? '' : undefined}
          data-lector={linea.lectores.includes(nucleo) ? '' : undefined}
        >
          {nucleo}
        </i>
      ))}
    </span>
  );
}

/** La hoja de una línea en la memoria, con el apunte de quién la tiene. */
function LaLinea({ estado, pieza, linea }: Quieto & { readonly linea: number }) {
  const una = estado.sistema.memoria[linea];
  if (una === undefined) return null;
  return (
    <div className="coh-linea" data-atrasada={memoriaAlDia(estado, linea) ? undefined : ''}>
      <Casillas
        estado={estado}
        pieza={pieza}
        id={`memoria/linea-${linea}`}
        linea={linea}
        datos={una.datos}
        viejas={(variable, sitio) => una.datos[sitio]?.version !== estado.sistema.vigente[variable]?.version}
      />
      <Apunte estado={estado} linea={una} />
    </div>
  );
}

function Memoria({
  estado,
  anterior,
  pieza,
  llegadas,
}: ParaDibujar & { readonly llegadas: ReadonlyMap<string, number> }) {
  const { configuracion, sistema } = estado;
  return (
    <div className="coh-memoria" {...pieza('memoria')}>
      <p className="coh-nombre">
        {configuracion.protocolo === 'directorio' ? 'Memoria y directorio' : 'Memoria'}
      </p>
      <div className="coh-archivo" style={con({ '--lineas': sistema.memoria.length })}>
        {sistema.memoria.map((_, linea) => {
          const id = `memoria/linea-${linea}`;
          const cambia =
            anterior !== null &&
            (anterior.sistema.memoria[linea] !== sistema.memoria[linea] ||
              memoriaAlDia(anterior, linea) !== memoriaAlDia(estado, linea));
          return (
            <div key={linea} className="coh-sitio" {...pieza(id)}>
              <LaLinea estado={estado} pieza={pieza} linea={linea} />
              {cambia && (
                <Antes hasta={llegadas.get(id) ?? AL_FINAL}>
                  <LaLinea estado={anterior} pieza={INERTE} linea={linea} />
                </Antes>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Lo que dice una casilla de la tabla, en corto. La ficha de la pieza lo dice entero. */
function enCorto(casilla: CasillaPropia | CasillaAjena, estado: EstadoDeCopia, echa: boolean): string {
  if ('manda' in casilla) {
    const flechas = casilla.manda.map((destino) => (destino === 'la-memoria' ? '↓' : '↑')).join('');
    return flechas === '' ? casilla.queda : `${casilla.queda} ${flechas}`;
  }
  const { mensaje, queda, siEstaSola, conLaLinea } = casilla;
  if (echa) return mensaje === null ? '–' : `${mensaje}${conLaLinea ? ' ↓' : ''}`;
  if (mensaje === null) return estado === queda ? queda : `→ ${queda}`;
  return `${mensaje} → ${siEstaSola === undefined ? '' : `${siEstaSola}/`}${queda}`;
}

const COLUMNAS = [...PROPIOS, ...AJENOS] as const;
const CABECERA = ['lee', 'escribe', 'la echa', 'lee', 'escribe'] as const;

function Tabla({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { protocolo } = estado.configuracion;
  const usadas = new Set(estado.casillas);
  return (
    <div className="coh-tabla" {...pieza('tabla')}>
      <p className="coh-tabla__titulo">
        <b>{NOMBRES_DE_PROTOCOLO[protocolo]}</b>
        <span>↑ la manda a quien la pide</span> <span>↓ a la memoria</span>
      </p>
      <div className="coh-tabla__cabecera" aria-hidden>
        <span className="coh-tabla__suyo">su núcleo</span>
        <span className="coh-tabla__otro">otro núcleo</span>
        {CABECERA.map((que, lugar) => (
          <span key={lugar} style={{ gridColumn: lugar + 2 }}>
            {que}
          </span>
        ))}
      </div>
      {estadosDe(protocolo).map((cual) => {
        const fila = filaDe(protocolo, cual);
        const id = `tabla/${cual.toLowerCase()}`;
        return (
          <div key={cual} className="coh-tabla__fila" {...pieza(id)}>
            <b className="coh-letra">{cual}</b>
            {COLUMNAS.map((columna) => {
              const suya = `${id}/${columna.toLowerCase()}`;
              return (
                <span
                  key={columna}
                  className="coh-casilla"
                  data-usada={usadas.has(suya) ? '' : undefined}
                  {...pieza(suya)}
                >
                  {enCorto(fila[columna], cual, columna === 'echar')}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza, relacion }: Props) {
  const { programas } = estado.configuracion;
  const llegadas = llegadasDe(anterior === null ? [] : viajesDe(anterior, estado));
  const medidas: Medidas = {
    '--este-paso': paso,
    '--nucleos': programas.length,
    '--hoja': anchoDeHoja(estado.configuracion),
  };
  return (
    <div
      className="coh banco__desliza"
      style={medidas}
      data-apilada={vaApilada(estado.configuracion) ? '' : undefined}
      data-nucleos={programas.length}
    >
      <div className="coh-maquina">
        <div className="coh-nucleos">
          {programas.map((_, nucleo) => (
            <Nucleo
              key={nucleo}
              estado={estado}
              anterior={anterior}
              pieza={pieza}
              nucleo={nucleo}
              llegadas={llegadas}
            />
          ))}
        </div>
        <Red estado={estado} anterior={anterior} pieza={pieza} relacion={relacion} />
        <Memoria estado={estado} anterior={anterior} pieza={pieza} llegadas={llegadas} />
      </div>
      <Tabla estado={estado} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDeCoherencia, {
  Vista,
  viajes: ({ anterior, estado }) => viajesDe(anterior, estado),
  ajustes: [
    {
      clase: 'elegir',
      id: 'protocolo',
      rotulo: 'Protocolo',
      ayuda: 'Cambia la tabla que siguen todas las cachés.',
      opciones: PROTOCOLOS.map((valor) => ({ valor, rotulo: NOMBRES_DE_PROTOCOLO[valor] })),
      leer: ({ protocolo }) => protocolo,
      poner: (configuracion, valor) => ({
        ...configuracion,
        protocolo: PROTOCOLOS.find((uno) => uno === valor) ?? configuracion.protocolo,
      }),
    },
    {
      clase: 'elegir',
      id: 'colocacion',
      rotulo: 'Dónde caen las variables',
      ayuda: 'Las que comparten línea van y vienen juntas.',
      opciones: COLOCACIONES.map(({ id, rotulo }) => ({ valor: id, rotulo })),
      leer: colocacionDe,
      poner: colocar,
    },
    {
      clase: 'texto',
      id: 'programas',
      rotulo: 'Lo que hace cada núcleo',
      ayuda: 'Un renglón por núcleo, de uno a cuatro: `a = 7; r = c; b++; echa a`.',
      renglones: 4,
      leer: escribirProgramas,
      poner: leerProgramas,
    },
    {
      clase: 'activar',
      id: 'mensajes',
      rotulo: 'Ver cada mensaje',
      ayuda: 'Si no, cada paso es una operación entera.',
      leer: ({ ritmo }) => ritmo === 'mensaje',
      poner: (configuracion, cada): Props['configuracion'] => ({
        ...configuracion,
        ritmo: cada ? 'mensaje' : 'operacion',
      }),
    },
  ],
});
