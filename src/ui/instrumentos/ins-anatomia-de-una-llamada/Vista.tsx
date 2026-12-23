/**
 * El procesador es un impreso con siete casillas, y solo hay uno. El programa lo rellena, lo pasa por la ventanilla
 * del muro y se queda esperando con el sitio vacío. Al otro lado, el núcleo comprueba las casillas una por una.
 */
import type { ReactNode } from 'react';
import { mesaDeLaLlamada } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/instrumento.ts';
import {
  ABIERTOS,
  codigoDe,
  DEL_TEXTO,
  REGISTROS,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import type {
  Configuracion,
  Direccion,
  Estado,
  Peticion,
  Registro,
} from '#dominio/instrumentos/ins-anatomia-de-una-llamada/maquina.ts';
import { enTexto, PETICIONES } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import {
  comoVaElPrograma,
  comprobacionesDe,
  direccion,
  enLaCasilla,
  legible,
  loQueHaceElNucleo,
  memoriaPartida,
} from './lectura.ts';
import type { ComoVa, Marca } from './lectura.ts';

type Props = PropsDeVista<typeof mesaDeLaLlamada>;
type Dibujo = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

/** Una flecha corta, dibujada a pluma. */
function Flecha({ union }: { readonly union: ReturnType<Props['relacion']> }) {
  return (
    <svg className="llamada__flecha" viewBox="0 0 16 10" aria-hidden="true">
      <path d="M1 5.4C5 4.6 9 5.3 14 5M10.6 1.8C11.8 3.3 13 4.3 14.6 5 13 5.8 11.8 6.8 10.8 8.4" {...union} />
    </svg>
  );
}

// — El lado del programa ————————————————————————————————————————————————————————————

const COMO_VA: Readonly<Record<ComoVa, string>> = {
  corre: 'corre',
  mira: 'mira la respuesta',
  espera: 'espera',
  recibe: 'sigue su camino',
  acaba: 'ha terminado',
  nadie: 'nadie contesta',
};

function Programa({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  const { configuracion, linea, resultado, errno } = estado;
  const codigo = codigoDe(configuracion);
  const como = comoVaElPrograma(estado);
  const corre = como === 'corre' || como === 'mira';
  return (
    <div className="llamada__programa" data-como={como} {...pieza('programa')}>
      <p>
        <strong>Programa</strong> <i data-valor>{COMO_VA[como]}</i>
      </p>
      <ol>
        {codigo.map(({ texto }, lugar) => (
          <li key={texto} data-sigue={corre && lugar === linea ? '' : undefined}>
            {texto}
          </li>
        ))}
        {configuracion.peticion !== 'exit' && (
          <li className="llamada__devuelve" data-sigue={como === 'mira' ? '' : undefined}>
            y devuelve <b>{resultado === null ? '' : enTexto(resultado)}</b>
            {errno !== null && `, errno ${errno}`}
          </li>
        )}
      </ol>
    </div>
  );
}

/** La página del programa, byte a byte. `rsi` dice dónde se empieza a coger y `rdx`, hasta dónde. */
function Memoria({ estado, pieza, relacion }: Dibujo) {
  const { senalados, escritos, ceros } = memoriaPartida(estado);
  const apuntada = estado.registros.rsi === DEL_TEXTO;
  return (
    <div className="llamada__memoria" {...pieza('memoria')}>
      <p>
        su memoria
        {apuntada && (
          <span>
            <small>rsi</small>
            <Flecha union={relacion('registro-rsi', 'memoria')} />
          </span>
        )}
      </p>
      <p className="llamada__bytes">
        {senalados !== '' && <mark>{senalados}</mark>}
        {escritos}
        <span>{ceros}</span>
      </p>
    </div>
  );
}

/** Lo que han escrito unos bytes, con los ceros contados. */
function Bytes({ de }: { readonly de: string }) {
  const { texto, ceros } = legible(de);
  return (
    <>
      {texto}
      {ceros > 0 && (
        <i>
          {texto === '' ? '' : ' y '}
          {ceros} {ceros === 1 ? 'cero' : 'ceros'}
        </i>
      )}
    </>
  );
}

function Pantalla({ estado: { pantalla }, pieza }: Omit<Dibujo, 'relacion'>) {
  return (
    <div className="llamada__pantalla" data-vacia={pantalla === '' ? '' : undefined} {...pieza('pantalla')}>
      <small>pantalla</small>
      <p>
        <Bytes de={pantalla} />
      </p>
    </div>
  );
}

// — El impreso ————————————————————————————————————————————————————————————————————

/** Las casillas, por renglones. En la última columna, las dos que pisa `syscall`. */
const RENGLONES = [
  ['rax', 'rdi', 'rdx'],
  ['rsi', 'rcx'],
  ['rsp', 'r11'],
] as const satisfies readonly (readonly Registro[])[];

const quienLoTiene = ({ nivel, terminado, estrellado }: Estado): string => {
  if (estrellado) return 'estrellado';
  if (nivel === 3) return 'ejecuta el programa';
  return terminado ? 'ejecuta otra cosa' : 'ejecuta el núcleo';
};

function Impreso({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  return (
    <div className="llamada__impreso" {...pieza('procesador')}>
      <p>
        <strong>Procesador</strong> <i data-valor>{quienLoTiene(estado)}</i>
      </p>
      {RENGLONES.map((renglon, lugar) => (
        <div key={renglon.join(' ')} className="llamada__renglon">
          {lugar === 0 && (
            <span className="llamada__casilla" data-de="nivel" {...pieza('procesador/nivel')}>
              <small>nivel</small> <b data-valor>{estado.nivel}</b>
            </span>
          )}
          {renglon.map((registro) => (
            <span
              key={registro}
              className="llamada__casilla"
              data-de={registro}
              data-en-blanco={estado.registros[registro] === 0 ? '' : undefined}
              {...pieza(`registro-${registro}`)}
            >
              <small>{registro}</small> <b data-valor>{enLaCasilla(estado, registro)}</b>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** El sitio del impreso a un lado y a otro del muro. Vacío, es lo que espera quien lo ha entregado. */
function Sitio({ de, children }: { readonly de: 'programa' | 'nucleo'; readonly children?: ReactNode }) {
  return (
    <svg
      className="llamada__sitio"
      data-de={de}
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {children ?? <rect x="0.5" y="0.5" width="99" height="39" vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

function Muro({ cruza }: { readonly cruza: 'ida' | 'vuelta' | undefined }) {
  return (
    <div className="llamada__muro" data-cruza={cruza}>
      <span data-por="ida">syscall</span>
      <i />
      <span data-por="vuelta">sysret</span>
    </div>
  );
}

// — El lado del núcleo ————————————————————————————————————————————————————————————

const TRAZOS = {
  bien: 'M2.4 8.6C4 9.8 5.4 11.4 6.4 13.2 8 9 10.4 5.4 13.8 2.6',
  mal: 'M3 3.2C6.2 6 9.6 9.4 13 13.2M12.8 2.6C9.8 6.4 6.6 9.8 3 13',
} as const satisfies Readonly<Record<NonNullable<Marca>, string>>;

/** La casilla de una comprobación: vacía, con su visto bueno o con un aspa. */
function Comprobada({ marca }: { readonly marca: Marca }) {
  return (
    <svg className="llamada__marca" data-marca={marca ?? undefined} viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" />
      {marca !== null && <path d={TRAZOS[marca]} />}
    </svg>
  );
}

function Tabla({ estado, pieza, marca }: Omit<Dibujo, 'relacion'> & { readonly marca: Marca }) {
  const { peticion } = estado.configuracion;
  return (
    <p className="llamada__tabla" {...pieza('nucleo/tabla')}>
      <Comprobada marca={marca} />
      {Object.entries(PETICIONES).map(([numero, nombre]) => {
        const suya = nombre.replaceAll('`', '');
        return (
          <span key={numero} data-es={marca === 'bien' && suya === peticion ? '' : undefined}>
            {numero} <em>{suya}</em>
          </span>
        );
      })}
    </p>
  );
}

function Descriptores({ estado, pieza, relacion, marca }: Dibujo & { readonly marca: Marca }) {
  return (
    <p className="llamada__descriptores" {...pieza('nucleo/descriptores')}>
      <Comprobada marca={marca} />
      <i>abiertos:</i>
      {ABIERTOS.map((numero) => (
        <span
          key={numero}
          data-es={marca === 'bien' && numero === estado.configuracion.descriptor ? '' : undefined}
        >
          {numero}
        </span>
      ))}
      <Flecha union={relacion('nucleo/descriptores', 'pantalla')} />
      <i>pantalla</i>
    </p>
  );
}

/** En la pila del núcleo: primero solo el `rsp` del programa y después la copia de los siete. */
function Pila({ estado: { pilaApuntada, guardados }, pieza, relacion }: Dibujo) {
  if (pilaApuntada !== null) {
    return (
      <p className="llamada__pila" {...pieza('nucleo/hueco')}>
        <i>apuntado:</i> rsp <b data-valor>{direccion(pilaApuntada)}</b>
      </p>
    );
  }
  if (guardados === null) {
    return (
      <p className="llamada__pila" data-vacia="">
        <i>en su pila, nada</i>
      </p>
    );
  }
  return (
    <p className="llamada__pila" data-llena="" {...pieza('nucleo/guardados')}>
      <span>
        rax <b data-valor>{enTexto(guardados.rax)}</b>
      </span>
      {REGISTROS.filter((registro) => registro !== 'rax').map((registro) => (
        <small key={registro}>{registro}</small>
      ))}
      <Flecha union={relacion('nucleo/guardados', 'procesador')} />
    </p>
  );
}

function Nucleo({ estado, pieza, relacion }: Dibujo) {
  const { bufer, estrellado, configuracion, tarea } = estado;
  const { numero, descriptor, direccion: laDireccion } = comprobacionesDe(estado);
  return (
    <div
      className="llamada__nucleo"
      data-como={estrellado ? 'estrellado' : tarea === null ? 'parado' : 'trabaja'}
      {...pieza('nucleo')}
    >
      <p>
        <strong>Núcleo</strong> <i data-valor>{loQueHaceElNucleo(estado)}</i>
      </p>
      <Pila estado={estado} pieza={pieza} relacion={relacion} />
      <Tabla estado={estado} pieza={pieza} marca={numero} />
      <Descriptores estado={estado} pieza={pieza} relacion={relacion} marca={descriptor} />
      <p className="llamada__direccion">
        {configuracion.desconfia ? (
          <>
            <Comprobada marca={laDireccion} />
            <i>la dirección es del programa</i>
          </>
        ) : (
          <i>de la dirección se fía</i>
        )}
      </p>
      {bufer === '' ? (
        <p className="llamada__copia" data-vacia="">
          <i>sin copiar</i>
        </p>
      ) : (
        <p className="llamada__copia" {...pieza('nucleo/bufer')}>
          <Bytes de={bufer} />
        </p>
      )}
      {estrellado && (
        <svg
          className="llamada__grieta"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          role="img"
          aria-label="El núcleo se ha estrellado"
        >
          <path d="M58 0 51 13 57 21 44 34 50 43 41 60M51 13 34 20 22 17M57 21 74 28 81 25 100 33M44 34 27 41 19 52M50 43 66 49 71 60" />
        </svg>
      )}
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————————

const CRUCES: Readonly<Partial<Record<Suceso['que']['tipo'], 'ida' | 'vuelta'>>> = {
  cruza: 'ida',
  vuelve: 'vuelta',
};

/** La dirección del núcleo tiene dieciséis cifras: con ella, las instrucciones necesitan casi todo el ancho. */
const esLarga = ({ configuracion: { direccion: cual, peticion } }: Estado): boolean =>
  cual === 'nucleo' && (peticion === 'write' || peticion === 'inventada');

function Vista({ estado, pieza, relacion, sucesos, medio }: Props) {
  const tipo = sucesos[0]?.que.tipo;
  return (
    <div
      className="llamada banco__desliza"
      data-en={estado.nivel === 0 ? 'nucleo' : 'programa'}
      data-larga={esLarga(estado) ? '' : undefined}
      data-medio={medio}
    >
      <Programa estado={estado} pieza={pieza} />
      <Memoria estado={estado} pieza={pieza} relacion={relacion} />
      <Pantalla estado={estado} pieza={pieza} />
      <Sitio de="programa">
        {estado.tarea !== null && (
          <rect
            x="0.5"
            y="0.5"
            width="99"
            height="39"
            vectorEffect="non-scaling-stroke"
            {...relacion('programa', 'nucleo')}
          />
        )}
      </Sitio>
      <Muro cruza={tipo === undefined ? undefined : CRUCES[tipo]} />
      <Sitio de="nucleo" />
      <Nucleo estado={estado} pieza={pieza} relacion={relacion} />
      <Impreso estado={estado} pieza={pieza} />
    </div>
  );
}

// — Lo que se mueve en cada paso ————————————————————————————————————————————————————

const contados = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);
const deRegistro = (registro: Registro, hacia: string, que: string): Viaje => ({
  desde: `registro-${registro}`,
  hacia,
  que,
});

function viajesDe({ que }: Suceso, { registros, pilaApuntada }: Estado): readonly Viaje[] {
  switch (que.tipo) {
    case 'carga': {
      const { registro, valor } = que;
      const escrito = registro === 'rsi' ? direccion(valor) : enTexto(valor);
      return [{ desde: 'programa', hacia: `registro-${registro}`, que: escrito }];
    }
    case 'cruza':
      return [{ desde: 'programa', hacia: 'registro-rcx', que: direccion(que.vuelta) }];
    case 'cambia-de-pila':
      return [deRegistro('rsp', 'nucleo/hueco', direccion(registros.rsp))];
    case 'guarda':
      return pilaApuntada === null
        ? []
        : [{ desde: 'procesador', hacia: 'nucleo/guardados', que: 'los siete' }];
    case 'encuentra-la-funcion':
    case 'no-hay-funcion':
      return [deRegistro('rax', 'nucleo/tabla', enTexto(que.numero))];
    case 'encuentra-el-archivo':
    case 'no-hay-archivo':
      return [deRegistro('rdi', 'nucleo/descriptores', enTexto(que.descriptor))];
    case 'copia': {
      if (que.cuantos === 0) return [];
      const desde = que.deQuien === 'nucleo' ? 'nucleo' : 'memoria';
      return [{ desde, hacia: 'nucleo/bufer', que: contados(que.cuantos) }];
    }
    case 'es-del-nucleo':
    case 'falla-la-copia':
    case 'se-estrella':
      return [deRegistro('rsi', 'nucleo', direccion(que.direccion))];
    case 'escribe':
      return que.cuantos === 0
        ? []
        : [{ desde: 'nucleo/bufer', hacia: 'pantalla', que: contados(que.cuantos) }];
    case 'apunta-el-numero':
      return [{ desde: 'nucleo', hacia: 'nucleo/guardados', que: enTexto(que.pid) }];
    case 'restaura':
      return [{ desde: 'nucleo/guardados', hacia: 'procesador', que: 'los siete' }];
    case 'vuelve':
      return [deRegistro('rcx', 'programa', direccion(registros.rcx))];
    case 'traduce':
      return [deRegistro('rax', 'programa', enTexto(que.respuesta))];
    case 'acaba':
    case 'ya-ha-terminado':
      return [];
  }
}

const QUE_PIDE = {
  write: 'escribir, la 1',
  getpid: 'su número, la 39',
  exit: 'terminar, la 60',
  inventada: 'la 9999, que no existe',
} as const satisfies Readonly<Record<Peticion, string>>;
const QUE_DIRECCION = {
  texto: 'la de su saludo',
  ocho: 'la 8, que no es de nadie',
  nucleo: 'una del núcleo',
} as const satisfies Readonly<Record<Direccion, string>>;
const QUE_DESCRIPTOR = { 1: '1, abierto', 2: '2, abierto', 7: '7, cerrado' } as const satisfies Readonly<
  Record<Configuracion['descriptor'], string>
>;

const esPeticion = (valor: string): valor is Peticion => valor in QUE_PIDE;
const esDireccion = (valor: string): valor is Direccion => valor in QUE_DIRECCION;
const DESCRIPTORES = [1, 2, 7] as const satisfies readonly Configuracion['descriptor'][];
const CUANTOS = [0, 1, 5, 20, 50, 5000] as const;
const opcionesDe = (rotulos: Readonly<Record<string, string>>) =>
  Object.entries(rotulos).map(([valor, rotulo]) => ({ valor, rotulo }));
/** `getpid` y `exit` no llevan descriptor ni bytes. */
const llevaDatos = ({ peticion }: Configuracion): boolean => peticion === 'write' || peticion === 'inventada';

export default registrarVista(mesaDeLaLlamada, {
  Vista,
  viajes: ({ sucesos, anterior }) => sucesos.flatMap((suceso) => viajesDe(suceso, anterior)),
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'peticion',
      rotulo: 'El programa pide',
      opciones: opcionesDe(QUE_PIDE),
      leer: ({ peticion }) => peticion,
      poner: (configuracion, valor): Configuracion =>
        esPeticion(valor) ? { ...configuracion, peticion: valor } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'descriptor',
      rotulo: 'Por el descriptor',
      disponible: llevaDatos,
      opciones: opcionesDe(QUE_DESCRIPTOR),
      leer: ({ descriptor }) => String(descriptor),
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        descriptor: DESCRIPTORES.find((numero) => String(numero) === valor) ?? configuracion.descriptor,
      }),
    },
    {
      clase: 'elegir',
      id: 'direccion',
      rotulo: 'Desde la dirección',
      disponible: llevaDatos,
      opciones: opcionesDe(QUE_DIRECCION),
      leer: (configuracion) => configuracion.direccion,
      poner: (configuracion, valor): Configuracion =>
        esDireccion(valor) ? { ...configuracion, direccion: valor } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'cuantos',
      rotulo: 'Bytes que pide escribir',
      ayuda: 'El saludo mide 5. En la página del programa hay 4096.',
      disponible: llevaDatos,
      opciones: CUANTOS.map((cuantos) => ({ valor: String(cuantos), rotulo: String(cuantos) })),
      leer: ({ cuantos }) => String(cuantos),
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        cuantos: CUANTOS.find((numero) => String(numero) === valor) ?? configuracion.cuantos,
      }),
    },
    {
      clase: 'activar',
      id: 'desconfia',
      rotulo: 'El núcleo mira la dirección',
      disponible: llevaDatos,
      leer: ({ desconfia }) => desconfia,
      poner: (configuracion, desconfia): Configuracion => ({ ...configuracion, desconfia }),
    },
  ],
});
