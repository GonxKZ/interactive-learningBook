/**
 * Mesa de juguete para probar el arnés: unos hilos que suman uno a una cuenta compartida, cada uno un
 * número fijo de vueltas, en el orden que se elija. Está bien hecha; `defectuosos.ts` la estropea de
 * todas las maneras que el arnés tiene que descubrir.
 */
import type { Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export interface ConfiguracionDeCuenta {
  readonly hilos: number;
  readonly vueltas: number;
}

export interface Hilo {
  readonly hechas: number;
}

export interface EstadoDeCuenta {
  readonly hilos: readonly Hilo[];
  readonly vueltas: number;
  readonly cuenta: number;
  /** Nanosegundos desde el principio: cada suma tarda diez. */
  readonly ns: number;
}

export interface AccionDeCuenta {
  readonly hilo: number;
}

export type SucesoDeCuenta =
  | { readonly tipo: 'suma'; readonly hilo: number; readonly cuenta: number }
  | { readonly tipo: 'ya-ha-terminado'; readonly hilo: number }
  | { readonly tipo: 'no-existe'; readonly hilo: number };

export type MesaDeCuenta = Mesa<ConfiguracionDeCuenta, EstadoDeCuenta, AccionDeCuenta, SucesoDeCuenta>;
export type MotorDeCuenta = Motor<ConfiguracionDeCuenta, EstadoDeCuenta, AccionDeCuenta, SucesoDeCuenta>;

const alternativas = (estado: EstadoDeCuenta): readonly AccionDeCuenta[] =>
  estado.hilos.flatMap((hilo, posicion) => (hilo.hechas < estado.vueltas ? [{ hilo: posicion + 1 }] : []));

function examinar(estado: EstadoDeCuenta, id: string): PiezaViva | null {
  if (id === 'cuenta') {
    return {
      id,
      padre: null,
      nombre: 'La cuenta',
      valor: String(estado.cuenta),
      explicacion: 'Lo que han sumado entre todos los hilos.',
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'hilos') {
    return {
      id,
      padre: null,
      nombre: 'Los hilos',
      valor: `${estado.hilos.length} hilos`,
      explicacion: 'Cada hilo suma uno a la cuenta en cada vuelta.',
      partes: estado.hilos.map((_, posicion) => `hilo-${posicion + 1}`),
      relaciones: [],
    };
  }
  const numero = Number(/^hilo-([1-9]\d*)$/u.exec(id)?.[1]);
  const hilo = estado.hilos[numero - 1];
  if (hilo === undefined) return null;
  return {
    id,
    padre: 'hilos',
    nombre: `Hilo ${numero}`,
    valor: `${hilo.hechas} de ${estado.vueltas} vueltas`,
    explicacion: 'Suma uno a la cuenta en cada vuelta, sin que nadie lo interrumpa.',
    categoria: 'ilustracion',
    partes: [],
    relaciones: [{ tipo: 'alimenta', hacia: 'cuenta', explicacion: 'Cada vuelta suma uno a la cuenta.' }],
  };
}

export const motorDeCuenta: MotorDeCuenta = {
  id: 'lab01/cuenta',
  iniciar: ({ hilos, vueltas }) => ({
    hilos: Array.from({ length: hilos }, () => ({ hechas: 0 })),
    vueltas,
    cuenta: 0,
    ns: 0,
  }),
  reducir: (estado, { hilo }) => {
    const actual = estado.hilos[hilo - 1];
    if (actual === undefined) return { estado, sucesos: [{ tipo: 'no-existe', hilo }] };
    if (actual.hechas >= estado.vueltas) return { estado, sucesos: [{ tipo: 'ya-ha-terminado', hilo }] };
    const cuenta = estado.cuenta + 1;
    return {
      estado: {
        ...estado,
        hilos: estado.hilos.map((otro, posicion) =>
          posicion === hilo - 1 ? { hechas: otro.hechas + 1 } : otro,
        ),
        cuenta,
        ns: estado.ns + 10,
      },
      sucesos: [{ tipo: 'suma', hilo, cuenta }],
    };
  },
  siguiente: (estado) => alternativas(estado)[0] ?? null,
  alternativas,
  describir: ({ hilo }) => `El hilo ${hilo} suma uno`,
  reloj: { momento: ({ ns }) => ns, describir: (ns) => `${ns} ns` },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'suma':
        return {
          texto: `El hilo ${suceso.hilo} suma uno y la cuenta pasa a ${suceso.cuenta}.`,
          piezas: ['cuenta', `hilo-${suceso.hilo}`],
        };
      case 'ya-ha-terminado':
        return {
          texto: `El hilo ${suceso.hilo} ya ha dado todas sus vueltas y no suma nada.`,
          piezas: [`hilo-${suceso.hilo}`],
        };
      case 'no-existe':
        return { texto: `No hay ningún hilo ${suceso.hilo}.` };
    }
  },
  piezas: () => ['cuenta', 'hilos'],
  examinar,
  invariantes: [
    {
      nombre: 'la cuenta es la suma de las vueltas de todos los hilos',
      seCumple: ({ cuenta, hilos }) => cuenta === hilos.reduce((suma, { hechas }) => suma + hechas, 0),
    },
  ],
};

export type EscenarioDeCuenta = MesaDeCuenta['escenarios'][0];

export const dosHilos: EscenarioDeCuenta = {
  id: 'dos-hilos',
  titulo: 'Dos hilos',
  invitacion: 'Elige qué hilo avanza y mira cómo sube la cuenta.',
  configuracion: { hilos: 2, vueltas: 2 },
  horizonte: 10,
  fotogramas: [0, 4],
};

export const conVentaja: EscenarioDeCuenta = {
  id: 'con-ventaja',
  titulo: 'Uno sale con ventaja',
  invitacion: 'El primer hilo ya ha sumado una vez antes de empezar.',
  configuracion: { hilos: 2, vueltas: 3 },
  preparacion: [{ hilo: 1 }],
  horizonte: 8,
  fotogramas: [0, 2, 5],
};

export const masHilos: EscenarioDeCuenta = {
  id: 'mas-hilos',
  titulo: 'Dos hilos o tres',
  invitacion: 'En las dos historias cada hilo da dos vueltas. Mira hasta dónde sube cada cuenta.',
  configuracion: { hilos: 2, vueltas: 2 },
  comparar: { rotulos: ['Dos hilos', 'Tres hilos'], configuracion: { hilos: 3, vueltas: 2 } },
  horizonte: 8,
  fotogramas: [0, 4],
  prediccion: {
    pregunta: '¿En qué historia acaba más alta la cuenta?',
    opciones: ['En la de dos hilos', 'En la de tres hilos', 'Acaban igual'],
    segun: 'las-dos-historias',
    correcta: ([dos, tres]) => {
      const diferencia = dos.estado.cuenta - tres.estado.cuenta;
      if (diferencia > 0) return 0;
      return diferencia < 0 ? 1 : 2;
    },
    explicacion: ([dos, tres]) =>
      `Con dos hilos la cuenta acaba en ${dos.estado.cuenta}, y con tres, en ${tres.estado.cuenta}.`,
  },
};

export const libre: EscenarioDeCuenta = {
  id: 'libre',
  titulo: 'Libre',
  invitacion: 'Tres hilos de tres vueltas: decide tú el orden.',
  configuracion: { hilos: 3, vueltas: 3 },
  horizonte: 12,
  fotogramas: [0],
};

export const mesaDeCuenta: MesaDeCuenta = {
  ficha: {
    id: 'lab01/cuenta',
    titulo: 'Una cuenta compartida',
    resumen: 'Unos hilos suman uno a la misma cuenta, cada uno cuando le toca.',
    representa: ['El orden en que avanzan los hilos lo decide quien mira.'],
    omite: ['Las sumas no se interrumpen nunca, así que no hay carreras.'],
    fuentes: [{ recurso: '03-libro-2023-ostep-26-threads-intro', lugar: '§26.3 y §26.4' }],
  },
  motor: motorDeCuenta,
  escenarios: [dosHilos, conVentaja, masHilos, libre],
};
