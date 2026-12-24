import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

const secuencia: Secuencia = {
  id: 'sec-un-contador-que-baja-a-uno',
  titulo: 'Lo que `main` sabe cuando lee un 1',
  unidadDeTiempo: null,
  participantes: [
    {
      id: 'hilo',
      nombre: 'El otro hilo',
      queEs: 'Tiene uno de los dos `MiArc`. Lee el valor, lo escribe en la pantalla y suelta el suyo.',
    },
    {
      id: 'valor',
      nombre: 'El valor',
      queEs: 'Un `u32` corriente, sin nada de atómico. Empieza en 0.',
    },
    {
      id: 'contador',
      nombre: 'El contador',
      queEs: 'Un `AtomicUsize` con los dueños que hay. Empieza en 2.',
    },
    {
      id: 'main',
      nombre: '`main`',
      queEs: 'Tiene el otro `MiArc`, y pregunta una y otra vez si es el único dueño.',
    },
  ],
  intercambios: [
    {
      id: 'lee-el-valor',
      de: 'valor',
      a: 'hilo',
      sale: 0,
      llega: 1,
      texto: '0',
      explicacion: 'Una lectura normal. Está permitida porque hay dos dueños y los dos solo leen.',
    },
    {
      id: 'pregunta-pronto',
      de: 'contador',
      a: 'main',
      sale: 2,
      llega: 3,
      texto: '2',
      explicacion: 'Todavía hay dos dueños. `main` recibe un `None` y lo volverá a intentar.',
    },
    {
      id: 'resta',
      de: 'hilo',
      a: 'contador',
      sale: 4,
      llega: 5,
      texto: 'fetch_sub, Release',
      explicacion:
        'El hilo suelta el suyo. `Release` deja dicho que todo lo que ha hecho antes, como leer el valor, va antes que esta resta.',
    },
    {
      id: 'lee-el-uno',
      de: 'contador',
      a: 'main',
      sale: 6,
      llega: 7,
      texto: '1, Relaxed',
      explicacion:
        '`main` ve que es el único. Con `Relaxed` se queda con el número y no con lo que `Release` había dejado dicho. Con `Acquire` se llevaría las dos cosas.',
    },
    {
      id: 'escribe-el-valor',
      de: 'main',
      a: 'valor',
      sale: 8,
      llega: 9,
      texto: '1',
      explicacion:
        'Escribe en el mismo sitio que leyó el hilo. En este dibujo la lectura ha ido antes, pero ninguna línea del programa obliga a que sea así, y eso es una carrera de datos.',
    },
  ],
  actividades: [
    {
      id: 'espera',
      de: 'main',
      desde: 3,
      hasta: 6,
      texto: 'yield_now',
      explicacion: 'Deja pasar a otros antes de volver a preguntar.',
      espera: true,
    },
  ],
  citas: [
    {
      recurso: '10-2020-dang-jourdan-kaiser-dreyer-rustbelt-meets-relaxed-memory-popl20',
      lugar: '§5.3 y figura 11',
    },
  ],
};

export default secuencia;
