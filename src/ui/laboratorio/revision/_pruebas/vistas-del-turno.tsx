/** Una vista bien hecha de la mesa de la guía y muchas con un solo defecto, para probar la revisión. */
import { useId } from 'react';
import { mesaDelTurno } from '#aplicacion/laboratorio/_pruebas/turno.ts';
import { registrarVista } from '../../vista.ts';
import type { Dibujo, PropsDeVista, VistaRegistrada } from '../../vista.ts';
import type { ReglaDeVista } from '../revisar-vista.ts';

type Props = PropsDeVista<typeof mesaDelTurno>;
type Accion = Parameters<NonNullable<Props['actuar']>>[0];
type SuDibujo = Dibujo<Props['configuracion'], Props['estado'], Accion, Props['sucesos'][number]>;

const [comparada] = mesaDelTurno.escenarios;
if (comparada === undefined) throw new Error('La mesa del turno se ha quedado sin escenas');
const { comparar: _comparar, prediccion: _prediccion, ...sola } = comparada;

/** La mesa de la guía con una escena más en la que se pueden cambiar los ajustes. */
const mesa = { ...mesaDelTurno, escenarios: [comparada, { ...sola, id: 'libre', titulo: 'A tu manera' }] };

const FASES = { antes: 'fuera', dentro: 'dentro', despues: 'ha salido' } as const;
const HILOS = [1, 2] as const;

function Hilo({ estado, pieza, cual }: Pick<Props, 'estado' | 'pieza'> & { readonly cual: number }) {
  const fase = estado.hilos[cual - 1];
  return (
    <p {...pieza(`hilo-${cual}`)} data-fase={fase}>
      Hilo {cual}: {fase === undefined ? '' : FASES[fase]}
    </p>
  );
}

function Turno({ estado, pieza, relacion, actuar, medio }: Props) {
  const punta = useId();
  const dentro = (cual: number) => estado.hilos[cual - 1] === 'dentro';
  const espera = (cual: number) =>
    estado.conCerrojo && estado.hilos[cual - 1] === 'antes' && estado.hilos.includes('dentro');
  return (
    <div className="turno">
      <div {...pieza('seccion')}>
        Sección crítica
        {HILOS.filter(dentro).map((cual) => (
          <Hilo key={cual} estado={estado} pieza={pieza} cual={cual} />
        ))}
      </div>
      {HILOS.filter((cual) => !dentro(cual)).map((cual) => (
        <Hilo key={cual} estado={estado} pieza={pieza} cual={cual} />
      ))}
      <svg viewBox="0 0 100 20">
        <marker id={punta} />
        {HILOS.filter(espera).map((cual) => (
          <path
            key={cual}
            {...relacion(`hilo-${cual}`, 'seccion')}
            d={`M0 ${cual}H100`}
            markerEnd={`url(#${punta})`}
          />
        ))}
      </svg>
      {medio === 'pantalla' && (
        <button type="button" disabled={actuar === null} onClick={() => actuar?.({ hilo: 1 })}>
          Que avance el hilo 1
        </button>
      )}
    </div>
  );
}

/** Las tres piezas, sin nada que diga cómo están. */
const SinEstado = ({ pieza }: Pick<Props, 'pieza'>) => (
  <>
    <div {...pieza('seccion')} />
    <p {...pieza('hilo-1')} />
    <p {...pieza('hilo-2')} />
  </>
);

const cerrojo = {
  clase: 'activar',
  id: 'cerrojo',
  rotulo: 'Con cerrojo',
  leer: ({ conCerrojo }: Props['configuracion']) => conCerrojo,
  poner: (configuracion: Props['configuracion'], conCerrojo: boolean) => ({ ...configuracion, conCerrojo }),
} as const;
const programa = {
  clase: 'texto',
  id: 'programa',
  rotulo: 'Programa',
  renglones: 2,
  leer: () => 'lock',
} as const;

const con = (cambios: Partial<SuDibujo>): VistaRegistrada =>
  registrarVista(mesa, { Vista: Turno, ajustes: [cerrojo], ...cambios });

/** La buena, con algo más al lado. */
const junto = (Algo: (props: Props) => React.ReactNode): VistaRegistrada =>
  con({
    Vista: (props) => (
      <>
        <Turno {...props} />
        <Algo {...props} />
      </>
    ),
  });

export const vistaDelTurno = con({});

let veces = 0;

/** Cada una se aparta de la buena en una sola cosa. */
export const DEFECTUOSAS: readonly (readonly [
  que: string,
  regla: ReglaDeVista,
  dice: RegExp,
  vista: VistaRegistrada,
])[] = [
  [
    'falla en un estado',
    'dibujo',
    /La vista falla: no me lo esperaba/u,
    junto(({ estado }) => {
      if (estado.hilos[1] === 'despues') throw new Error('no me lo esperaba');
      return null;
    }),
  ],
  [
    'cambia el estado que recibe',
    'dibujo',
    /La vista falla: Cannot assign/u,
    junto(({ estado }) => {
      Object.assign(estado, { coincidencia: 7 });
      return null;
    }),
  ],
  [
    'cuenta cuántas veces la han llamado',
    'dibujo',
    /no se dibuja dos veces igual/u,
    junto(() => (veces += 1)),
  ],
  [
    'solo funciona si hay un paso anterior',
    'dibujo',
    /La vista falla si ese estado es el de partida: ¿y antes\?/u,
    junto(({ anterior, estado }) => {
      if (anterior === null && estado.hilos.includes('dentro')) throw new Error('¿y antes?');
      return null;
    }),
  ],
  [
    'cuenta con poder actuar siempre',
    'dibujo',
    /con la pregunta sin contestar: La vista falla/u,
    junto(({ medio, actuar }) => {
      if (medio === 'pantalla' && actuar === null) throw new Error('sin actuar');
      return null;
    }),
  ],
  [
    'olvida una pieza',
    'piezas',
    /No se dibuja «hilo-2» \(Hilo 2\), que existe/u,
    con({
      Vista: ({ estado, pieza }) => (
        <>
          <p {...pieza('seccion')}>{estado.hilos.join(', ')}</p>
          <Hilo estado={estado} pieza={pieza} cual={1} />
        </>
      ),
    }),
  ],
  [
    'dibuja una pieza que no existe',
    'piezas',
    /Se dibuja «cerrojo», y en este estado no existe/u,
    junto(({ pieza }) => <i {...pieza('cerrojo')} />),
  ],
  [
    'dibuja dos veces la misma pieza',
    'piezas',
    /«seccion» está en 2 elementos/u,
    junto(({ pieza }) => <i {...pieza('seccion')} />),
  ],
  [
    'escribe el atributo a mano en lugar de repartir la pieza',
    'piezas',
    /«seccion» no conserva lo que reparte pieza\('seccion'\): role, tabindex, aria-label/u,
    con({
      Vista: (props) => (
        <Turno
          {...props}
          pieza={(id) => ({
            ...props.pieza(id),
            role: undefined,
            tabIndex: undefined,
            'aria-label': undefined,
          })}
        />
      ),
    }),
  ],
  [
    'cambia el nombre accesible que pone el banco',
    'piezas',
    /no conserva lo que reparte pieza\('seccion'\): aria-label$/mu,
    con({
      Vista: (props) => (
        <Turno {...props} pieza={(id) => ({ ...props.pieza(id), 'aria-label': 'Un dibujo' })} />
      ),
    }),
  ],
  [
    'dibuja una flecha que el motor no declara',
    'relaciones',
    /una flecha de «hilo-1» a «hilo-2» que «hilo-1» no declara/u,
    junto(({ relacion }) => <b {...relacion('hilo-1', 'hilo-2')} />),
  ],
  [
    'no enseña lo que cambia, y solo cambia el número de paso',
    'cambios',
    /Se dibuja igual que escena .*, paso 0, y no es lo mismo: «seccion»: «vacía» y «1 dentro»/u,
    con({
      Vista: ({ pieza, paso, pasos }) => (
        <>
          <SinEstado pieza={pieza} />
          Paso {paso} de {pasos}
        </>
      ),
    }),
  ],
  [
    'en papel no enseña lo que cambia',
    'cambios',
    /en papel: Se dibuja igual que/u,
    con({
      Vista: (props) =>
        props.medio === 'pantalla' ? <Turno {...props} /> : <SinEstado pieza={props.pieza} />,
    }),
  ],
  [
    'pone un id a mano',
    'identificadores',
    /El id «punta» está escrito a mano/u,
    junto(() => <b id="punta" />),
  ],
  [
    'repite un id de los buenos',
    'identificadores',
    /está dos veces en el dibujo/u,
    junto(function DosVeces() {
      const id = useId();
      return (
        <>
          <b id={id} />
          <b id={id} />
        </>
      );
    }),
  ],
  [
    'deja un botón en papel',
    'papel',
    /en papel: Queda un <button>/u,
    con({ Vista: (props) => <Turno {...props} medio="pantalla" /> }),
  ],
  [
    'tiene un botón que no dice qué hace',
    'controles',
    /Un <button> no dice qué hace/u,
    junto(({ medio }) => medio === 'pantalla' && <button type="button" />),
  ],
  [
    'tiene un ajuste que no cambia nada',
    'ajustes',
    /ajuste «cerrojo»: Al poner false, se lee true/u,
    con({ ajustes: [{ ...cerrojo, poner: (configuracion) => configuracion }] }),
  ],
  [
    'cambia la configuración que recibe un ajuste',
    'ajustes',
    /ajuste «cerrojo»: Falla: Cannot assign/u,
    con({ ajustes: [{ ...cerrojo, poner: (suya, conCerrojo) => Object.assign(suya, { conCerrojo }) }] }),
  ],
  [
    'tiene dos ajustes con el mismo nombre',
    'ajustes',
    /ajuste «cerrojo»: Hay dos ajustes con el mismo nombre/u,
    con({ ajustes: [cerrojo, cerrojo] }),
  ],
  [
    'enseña los ajustes en una escena que no existe',
    'ajustes',
    /No hay ninguna escena «a-solas»/u,
    con({ ajustables: ['libre', 'a-solas'] }),
  ],
  [
    'tiene ajustes que no salen en ninguna escena',
    'ajustes',
    /Los ajustes no salen en ninguna escena/u,
    registrarVista(mesaDelTurno, { Vista: Turno, ajustes: [cerrojo] }),
  ],
  [
    'parte de una opción que no está entre las que ofrece',
    'ajustes',
    /ajuste «modo»: De partida vale «si», que no es ninguna de sus opciones/u,
    con({
      ajustes: [
        {
          clase: 'elegir',
          id: 'modo',
          rotulo: 'Modo',
          opciones: [{ valor: 'no', rotulo: 'Sin cerrojo' }],
          leer: ({ conCerrojo }) => (conCerrojo ? 'si' : 'no'),
          poner: (_, valor) => ({ conCerrojo: valor === 'si' }),
        },
      ],
    }),
  ],
  [
    'parte de un número fuera de lo que deja elegir',
    'ajustes',
    /ajuste «cuantos»: De partida vale 1, fuera de lo que deja elegir \(de 2 a 4\)/u,
    con({
      ajustes: [
        {
          clase: 'numero',
          id: 'cuantos',
          rotulo: 'Cuántos',
          minimo: 2,
          maximo: 4,
          leer: ({ conCerrojo }) => (conCerrojo ? 1 : 2),
          poner: () => ({ conCerrojo: false }),
        },
      ],
    }),
  ],
  [
    'no admite el texto que enseña',
    'ajustes',
    /ajuste «programa»: No admite el texto que él mismo enseña: no lo entiendo/u,
    con({ ajustes: [{ ...programa, poner: () => ({ error: 'no lo entiendo' }) }] }),
  ],
  [
    'se rompe con un texto a medias',
    'ajustes',
    /ajuste «programa»: Falla: Línea incompleta/u,
    con({
      ajustes: [
        {
          ...programa,
          poner: (configuracion, valor) => {
            if (valor !== 'lock') throw new Error('Línea incompleta');
            return configuracion;
          },
        },
      ],
    }),
  ],
  [
    'ofrece un botón que ahora no hace nada',
    'acciones',
    /Se ofrece «El hilo 9 entra en la sección crítica», que ahora no cambia ninguna pieza/u,
    con({ acciones: () => [{ hilo: 9 }] }),
  ],
];
