/**
 * El procesador es un chip con patas. Cada pata sale de un registro y llega hasta lo que señala su número: el primer
 * byte del texto, una fila de la tabla, la pila. Con `syscall` el chip pasa al otro lado del muro y las patas siguen
 * tocando lo mismo, así que el núcleo mira de una en una a dónde llevan antes de fiarse.
 */
import { mesaDeLaLlamada } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-anatomia-de-una-llamada/instrumento.ts';
import {
  ABIERTOS,
  DEL_NUCLEO,
  DEL_TEXTO,
  MEMORIA_DEL_NUCLEO,
  vueltaDe,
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
import { useSeguir } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import {
  comoVaElPrograma,
  comprobacionesDe,
  direccion,
  enLaCasilla,
  escritas,
  legible,
  loQueHaceElNucleo,
  marcaDe,
  memoriaPartida,
  pataDe,
  pideDelNucleo,
} from './lectura.ts';
import type { ComoVa, Marca } from './lectura.ts';

type Props = PropsDeVista<typeof mesaDeLaLlamada>;
type Dibujo = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

const llevaDatos = ({ peticion }: Configuracion): boolean => peticion === 'write' || peticion === 'inventada';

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

// — El lado del programa ————————————————————————————————————————————————————————————

const COMO_VA: Readonly<Record<ComoVa, string>> = {
  corre: 'corre',
  mira: 'mira rax',
  espera: 'espera',
  recibe: 'sigue',
  acaba: 'ha terminado',
  nadie: 'nadie contesta',
};

/** Unas cuantas hojas apiladas: la pila de alguien. */
const Montoncito = () => <i className="llamada-montoncito" aria-hidden="true" />;

type Atento = Omit<Dibujo, 'relacion'> & { readonly seMira: boolean };
const mirado = (seMira: boolean): '' | undefined => (seMira ? '' : undefined);

/** La página del programa, byte a byte. `rsi` dice dónde se empieza a coger y `rdx`, hasta dónde. */
function Memoria({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  const { senalados, escritos, ceros, sigue } = memoriaPartida(estado);
  return (
    <div className="llamada-memoria" {...pieza('memoria')}>
      <p className="llamada-titulo">
        <i>su memoria</i>
      </p>
      <p className="llamada-pagina">
        <small>{direccion(DEL_TEXTO)}</small>
        {senalados !== '' && <mark>{senalados}</mark>}
        {escritos}
        <span>{ceros}</span>
        <i>{sigue ? <mark>más ceros</mark> : 'más ceros'}</i>
      </p>
    </div>
  );
}

function Programa({ estado, pieza, seMira }: Atento) {
  const { configuracion, linea, resultado, errno } = estado;
  const como = comoVaElPrograma(estado);
  return (
    <div className="llamada-programa" data-como={como} {...pieza('programa')}>
      <p className="llamada-titulo" data-se-mira={mirado(seMira)}>
        <strong>Programa</strong> <i data-valor>{COMO_VA[como]}</i>
      </p>
      <ol>
        {escritas(configuracion).map((texto, lugar) => (
          <li key={texto} data-actual={como === 'corre' && lugar === linea ? '' : undefined}>
            {texto}
          </li>
        ))}
        <li className="llamada-vuelta" data-actual={como === 'mira' ? '' : undefined}>
          {direccion(vueltaDe(configuracion))}
          {configuracion.peticion !== 'exit' && ' mira rax'}
        </li>
        <li className="llamada-devuelve">
          {configuracion.peticion === 'exit' ? (
            ' '
          ) : (
            <>
              devuelve <b>{resultado === null ? '' : enTexto(resultado)}</b>
              {errno !== null && `, errno ${errno}`}
            </>
          )}
        </li>
      </ol>
      <Memoria estado={estado} pieza={pieza} />
      <p className="llamada-su-pila">
        <i>su pila</i>
        <Montoncito />
      </p>
    </div>
  );
}

// — El muro ———————————————————————————————————————————————————————————————————————

const PUNTAS = { ida: 'M5 1V9M2 6 5 9.4 8 6', vuelta: 'M5 9.4V1M2 4 5 .6 8 4' } as const;

function Muro({ estado, relacion }: Omit<Dibujo, 'pieza'>) {
  return (
    <div className="llamada-muro">
      {(['ida', 'vuelta'] as const).map((por) => (
        <span key={por} data-por={por}>
          <svg viewBox="0 0 10 10" aria-hidden="true" focusable="false">
            <path
              d={PUNTAS[por]}
              {...(por === 'vuelta' && estado.tarea !== null ? relacion('programa', 'nucleo') : {})}
            />
          </svg>
          {por === 'ida' ? 'syscall' : 'sysret'}
        </span>
      ))}
    </div>
  );
}

// — El chip ———————————————————————————————————————————————————————————————————————

const FILAS = Object.keys(PETICIONES);

/** Va derecha del registro a lo que señala. Si no hay nada, se queda corta y acaba en un aro. */
function Pata({
  estado,
  registro,
  relacion,
}: Omit<Dibujo, 'pieza'> & {
  readonly registro: Registro;
}) {
  const pata = pataDe(estado, registro);
  // La de `rdx` hacia abajo pasaría por encima de `rdi`: lo que coge del núcleo se ve allí, en la raya de debajo.
  if (pata === null || (registro === 'rdx' && pata.hacia === 'abajo')) return null;
  const { hacia, toca } = pata;
  const fila = registro === 'rax' ? FILAS.indexOf(String(estado.registros.rax)) : 0;
  const medidas: Medidas = { '--por': fila };
  return (
    <span
      className="llamada-pata"
      data-de={registro}
      data-hacia={hacia}
      data-suelta={toca === null ? '' : undefined}
      data-segundo={registro === 'rdi' && estado.registros.rdi === 2 ? '' : undefined}
      style={medidas}
    >
      <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path
          d={hacia === 'arriba' ? 'M5 100V0' : 'M5 0V100'}
          {...(toca === null ? {} : relacion(`registro-${registro}`, toca))}
        />
      </svg>
    </span>
  );
}

const TRAZOS = {
  bien: 'M2.4 8.6C4 9.8 5.4 11.4 6.4 13.2 8 9 10.4 5.4 13.8 2.6',
  mal: 'M3 3.2C6.2 6 9.6 9.4 13 13.2M12.8 2.6C9.8 6.4 6.6 9.8 3 13',
} as const satisfies Readonly<Record<NonNullable<Marca>, string>>;

/** Lo que apunta el núcleo al mirar un registro: que vale, o que no. */
const Visto = ({ marca }: { readonly marca: NonNullable<Marca> }) => (
  <svg className="llamada-visto" data-marca={marca} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d={TRAZOS[marca]} />
  </svg>
);

function Casilla({ estado, pieza, relacion, registro }: Dibujo & { readonly registro: Registro }) {
  const marca = marcaDe(estado, registro);
  return (
    <span
      className="llamada-casilla"
      data-de={registro}
      data-en-blanco={estado.registros[registro] === 0 ? '' : undefined}
      {...pieza(`registro-${registro}`)}
    >
      <small>{registro}</small>
      {marca !== null && <Visto marca={marca} />}
      <b data-valor>{enLaCasilla(estado, registro)}</b>
      <Pata estado={estado} registro={registro} relacion={relacion} />
    </span>
  );
}

/** Por donde se leen: primero los que miran hacia arriba y después los que miran hacia abajo. */
const PUESTOS = ['rcx', 'r11', 'rsi', 'rdx', 'rsp', 'rax', 'rdi'] as const satisfies readonly Registro[];

function Chip({ estado, pieza, relacion }: Dibujo) {
  const { nivel, terminado, estrellado } = estado;
  return (
    <div
      className="llamada-chip"
      data-parado={estrellado || (terminado && nivel === 0) ? '' : undefined}
      {...pieza('procesador')}
    >
      <p className="llamada-rotulo">Procesador</p>
      {PUESTOS.map((registro) => (
        <Casilla key={registro} estado={estado} registro={registro} pieza={pieza} relacion={relacion} />
      ))}
      <span className="llamada-casilla" data-de="nivel" {...pieza('procesador/nivel')}>
        <small>nivel</small>
        <b data-valor>{nivel}</b>
      </span>
    </div>
  );
}

// — El lado del núcleo ————————————————————————————————————————————————————————————

function Tabla({ estado, pieza }: Omit<Dibujo, 'relacion'>) {
  const { peticion } = estado.configuracion;
  const encontrada = estado.tarea !== null && comprobacionesDe(estado).numero === 'bien';
  return (
    <p className="llamada-tabla" {...pieza('nucleo/tabla')}>
      {Object.entries(PETICIONES).map(([numero, nombre]) => {
        const suya = nombre.replaceAll('`', '');
        return (
          <span key={numero} data-es={encontrada && suya === peticion ? '' : undefined}>
            <b>{numero}</b> {suya}
          </span>
        );
      })}
    </p>
  );
}

/** Lo que hay en la dirección que ha dado el programa, cuando es de este lado del muro. */
function Suyos({ estado: { registros }, relacion }: Omit<Dibujo, 'pieza'>) {
  const { rsi, rdx } = registros;
  const cogidos = rsi === DEL_NUCLEO ? Math.min(rdx, MEMORIA_DEL_NUCLEO.length) : 0;
  return (
    <p className="llamada-suyos">
      <small>{direccion(DEL_NUCLEO)}</small>
      {cogidos > 0 && (
        <mark {...relacion('registro-rdx', 'nucleo')}>
          <Bytes de={MEMORIA_DEL_NUCLEO.slice(0, cogidos)} />
        </mark>
      )}
      <Bytes de={MEMORIA_DEL_NUCLEO.slice(cogidos)} />
    </p>
  );
}

/** Los bytes que ha cogido el núcleo. Lo que escribe es esta copia. */
const Copia = ({ estado: { bufer }, pieza }: Omit<Dibujo, 'relacion'>) => (
  <div className="llamada-datos">
    {bufer === '' ? (
      <p className="llamada-copia" data-vacia="">
        <i>copia</i>
      </p>
    ) : (
      <p className="llamada-copia" {...pieza('nucleo/bufer')}>
        <Bytes de={bufer} />
      </p>
    )}
  </div>
);

function Descriptores({ estado, pieza, relacion }: Dibujo) {
  const { descriptor } = estado.configuracion;
  const encontrado = estado.tarea !== null && comprobacionesDe(estado).descriptor === 'bien';
  return (
    <p className="llamada-descriptores" {...pieza('nucleo/descriptores')}>
      {ABIERTOS.map((numero) => (
        <span key={numero} data-es={encontrado && numero === descriptor ? '' : undefined}>
          {numero}
        </span>
      ))}
      <svg viewBox="0 0 30 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M7 0C7 32 15 26 15 52M23 0C23 32 15 26 15 52" />
        <path d="M15 52V100" {...relacion('nucleo/descriptores', 'pantalla')} />
      </svg>
    </p>
  );
}

/** La pila del núcleo y el hueco en el que apunta la del programa mientras no puede guardar lo demás. */
function Pila({ estado: { pilaApuntada, guardados, respuesta }, pieza, relacion }: Dibujo) {
  return (
    <div className="llamada-pila">
      {guardados === null ? (
        <p className="llamada-guardados" data-vacia="">
          <i>su pila</i>
        </p>
      ) : (
        <p
          className="llamada-guardados"
          data-contestada={respuesta === null ? undefined : ''}
          {...pieza('nucleo/guardados')}
        >
          rax <b data-valor>{enTexto(guardados.rax)}</b>
          <i>y seis más</i>
        </p>
      )}
      <Montoncito />
      {pilaApuntada === null ? (
        <p className="llamada-hueco" data-vacia="">
          <i>para rsp</i>
        </p>
      ) : (
        <p className="llamada-hueco" {...pieza('nucleo/hueco')}>
          <b data-valor>{direccion(pilaApuntada)}</b>
          <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M5 100V0" {...relacion('nucleo/hueco', 'programa')} />
          </svg>
        </p>
      )}
    </div>
  );
}

function Nucleo({ estado, pieza, relacion, seMira }: Dibujo & { readonly seMira: boolean }) {
  const { estrellado, tarea } = estado;
  return (
    <div
      className="llamada-nucleo"
      data-como={estrellado ? 'estrellado' : tarea === null ? 'parado' : 'trabaja'}
      data-se-mira={mirado(seMira)}
      {...pieza('nucleo')}
    >
      <Tabla estado={estado} pieza={pieza} />
      <Copia estado={estado} pieza={pieza} />
      <Descriptores estado={estado} pieza={pieza} relacion={relacion} />
      <Pila estado={estado} pieza={pieza} relacion={relacion} />
      {pideDelNucleo(estado.configuracion) && <Suyos estado={estado} relacion={relacion} />}
      <p className="llamada-titulo">
        <strong>Núcleo</strong> <i data-valor>{loQueHaceElNucleo(estado)}</i>
      </p>
      {estrellado && (
        <svg
          className="llamada-grieta"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          role="img"
          aria-label="El núcleo se ha estrellado"
        >
          <path d="M41 0 38 8 43 17 37 27 45 36 40 45 47 52 44 60M43 17 56 24 61 31 73 27M37 27 31 24 27 31M45 36 55 40 58 48 64 51" />
        </svg>
      )}
    </div>
  );
}

function Pantalla({ estado: { pantalla }, pieza, seMira }: Atento) {
  return (
    <div className="llamada-pantalla" data-se-mira={mirado(seMira)} {...pieza('pantalla')}>
      <i>pantalla</i>
      <span className="llamada-cristal">
        <Bytes de={pantalla} />
        <b aria-hidden="true" />
      </span>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————————

const CRUCES: Readonly<Partial<Record<Suceso['que']['tipo'], 'ida' | 'vuelta'>>> = {
  cruza: 'ida',
  vuelve: 'vuelta',
};

/** Lo que tiene que quedar a la vista cuando no cabe todo: quien está trabajando o, si acaba de escribir, la pantalla. */
const LO_QUE_SE_MIRA = '[data-se-mira]';

/** Los renglones del programa más largo. Los demás dejan sitio debajo, y al cambiar de petición no se mueve nada. */
const LINEAS = 7;
/** La dirección a la que se vuelve y lo que devuelve. */
const RENGLONES_DE_LA_VUELTA = 2;

function Vista({ estado, pieza, relacion, sucesos, paso }: Props) {
  const entero = useSeguir<HTMLDivElement>(LO_QUE_SE_MIRA, paso);
  const { configuracion, nivel } = estado;
  const tipo = sucesos[0]?.que.tipo;
  const medidas: Medidas = {
    '--este-paso': paso,
    '--lineas': LINEAS,
    '--sobran': LINEAS - RENGLONES_DE_LA_VUELTA - escritas(configuracion).length,
  };
  const seMira = tipo === 'escribe' ? 'pantalla' : nivel === 0 ? 'nucleo' : 'programa';
  return (
    <div ref={entero} className="llamada banco__desliza">
      <div
        className="llamada-plano"
        data-nivel={nivel}
        data-cruza={tipo === undefined ? undefined : CRUCES[tipo]}
        data-del-nucleo={pideDelNucleo(configuracion) ? '' : undefined}
        style={medidas}
      >
        <div className="llamada-suelo" />
        <div className="llamada-sitio" />
        <Programa estado={estado} pieza={pieza} seMira={seMira === 'programa'} />
        <Muro estado={estado} relacion={relacion} />
        <Nucleo estado={estado} pieza={pieza} relacion={relacion} seMira={seMira === 'nucleo'} />
        <Chip estado={estado} pieza={pieza} relacion={relacion} />
        <Pantalla estado={estado} pieza={pieza} seMira={seMira === 'pantalla'} />
      </div>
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
    case 'traduce':
      return [deRegistro('rax', 'programa', enTexto(que.respuesta))];
    // En estos dos se mueve el chip entero.
    case 'cruza':
    case 'vuelve':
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
