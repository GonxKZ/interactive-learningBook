import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const INFLUENCIAS = '05-2026-rust-reference-influences';

const texto = `use std::sync::mpsc;
use std::thread;

#[derive(Debug)]
enum Forma {
    Circulo(f64),
    Caja(f64, f64),
}

trait Area {
    fn area(&self) -> f64;
}

impl Area for Forma {
    fn area(&self) -> f64 {
        match self {
            Forma::Circulo(radio) => 3.14 * radio * radio,
            Forma::Caja(ancho, alto) => ancho * alto,
        }
    }
}

fn main() {
    let (envia, recibe) = mpsc::channel();
    thread::spawn(move || {
        for forma in [Forma::Circulo(1.0), Forma::Caja(2.0, 3.0)] {
            envia.send(forma).unwrap();
        }
    });
    while let Ok(forma) = recibe.recv() {
        println!("{forma:?} mide {}", forma.area());
    }
}
`;

const diseccion: Diseccion = {
  id: 'dis-rust-con-ideas-de-otros',
  titulo: 'Un programa de Rust, con sus acreedores',
  pregunta: '¿A qué lenguaje le debe Rust cada cosa?',
  gramatica: 'rust',
  texto,
  seLee: 'Un hilo manda dos formas por un canal, y el hilo principal las recibe y escribe lo que miden.',
  tramos: {
    atributo: [{ linea: 4, columna: 1, lineaFinal: 4, columnaFinal: 17 }],
    enum: [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 11 }],
    trait: [{ linea: 10, columna: 1, lineaFinal: 10, columnaFinal: 11 }],
    referencia: [
      { linea: 11, columna: 13, lineaFinal: 11, columnaFinal: 18 },
      { linea: 15, columna: 13, lineaFinal: 15, columnaFinal: 18 },
    ],
    match: [{ linea: 16, columna: 9, lineaFinal: 16, columnaFinal: 14 }],
    canal: [{ linea: 24, columna: 27, lineaFinal: 24, columnaFinal: 42 }],
    mover: [{ linea: 25, columna: 19, lineaFinal: 25, columnaFinal: 23 }],
    clausura: [{ linea: 25, columna: 24, lineaFinal: 25, columnaFinal: 26 }],
    manda: [{ linea: 27, columna: 13, lineaFinal: 27, columnaFinal: 30 }],
    mientras: [{ linea: 30, columna: 5, lineaFinal: 30, columnaFinal: 24 }],
    macro: [{ linea: 31, columna: 9, lineaFinal: 31, columnaFinal: 17 }],
  },
  piezas: [
    {
      id: 'atributo',
      padre: null,
      nombre: '`#[derive(Debug)]`',
      categoria: 'observacion',
      queEs: 'Una nota para el compilador, pegada a lo que viene debajo.',
      porQue: 'Los atributos son de C#.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'enum',
      padre: null,
      nombre: '`enum Forma`',
      categoria: 'observacion',
      queEs: 'Un tipo que puede ser una cosa o la otra, cada una con sus datos.',
      porQue: 'Son los tipos algebraicos de SML y de OCaml. Un `enum` de C es solo un número con nombre.',
      sinElla: 'Una caja y un círculo tendrían que ser dos tipos con algo que los junte.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'trait',
      padre: null,
      nombre: '`trait Area`',
      categoria: 'observacion',
      queEs: 'Lo que tiene que saber hacer un tipo para que se le pueda pedir el área.',
      porQue: 'Son las clases de tipos de Haskell.',
      sinElla: 'El compilador no sabría si a una forma se le puede pedir el área.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'referencia',
      padre: null,
      nombre: '`&self`',
      categoria: 'observacion',
      queEs: 'Mirar un valor sin quedárselo.',
      porQue:
        'Las referencias son de C++. Que el compilador compruebe cuánto duran viene de ML Kit y de Cyclone.',
      sinElla: 'Pedir el área se quedaría con la forma, y después no se podría usar.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'match',
      padre: null,
      nombre: '`match`',
      categoria: 'observacion',
      queEs: 'Abre el valor, mira cuál es y saca sus datos.',
      porQue: 'También de SML y OCaml. Van juntos, porque un `enum` con datos sin `match` no se puede abrir.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'canal',
      padre: null,
      nombre: '`mpsc::channel()`',
      categoria: 'observacion',
      queEs: 'Un tubo con dos extremos. Por uno se envía y por el otro se recibe.',
      porQue: 'Son de Newsqueak, Alef y Limbo.',
      sinElla: 'Los dos hilos tendrían que compartir memoria y ponerse de acuerdo.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'mover',
      padre: null,
      nombre: '`move`',
      categoria: 'observacion',
      queEs: 'La función se queda con lo que usa, y nadie más puede usarlo después.',
      porQue: 'Mover valores en vez de copiarlos es de C++.',
      sinElla:
        'El compilador rechazaría el programa, porque el hilo podría durar más que lo que está usando.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'clausura',
      padre: null,
      nombre: '`||`',
      categoria: 'observacion',
      queEs: 'Los parámetros de una función sin nombre. Aquí no hay ninguno.',
      porQue: 'La forma de escribirla con dos barras es de Ruby.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'manda',
      padre: null,
      nombre: '`envia.send(…)`',
      categoria: 'observacion',
      queEs: 'Entrega la forma y se olvida de ella.',
      porQue: 'Pasar mensajes entre procesos que no comparten nada es de Erlang.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'mientras',
      padre: null,
      nombre: '`while let Ok(forma)`',
      categoria: 'observacion',
      queEs: 'Sigue mientras lo que llegue encaje con `Ok`, y le pone nombre a lo de dentro.',
      porQue: 'Es de Swift.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
    {
      id: 'macro',
      padre: null,
      nombre: '`println!`',
      categoria: 'observacion',
      queEs: 'Una macro. Se cambia por más código antes de compilar.',
      porQue: 'Las macros que no mezclan sus nombres con los tuyos son de Scheme.',
      cita: { recurso: INFLUENCIAS, lugar: '«Influences»' },
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'atributo',
      hacia: 'enum',
      explicacion: 'Le pide al compilador que escriba la función que imprime una forma.',
    },
    {
      tipo: 'necesita',
      desde: 'match',
      hacia: 'enum',
      explicacion: 'Abre los dos casos que hay en el `enum`. Si faltara uno, no compilaría.',
    },
    {
      tipo: 'necesita',
      desde: 'trait',
      hacia: 'referencia',
      explicacion: 'Lo que pide es una función que mire la forma sin quedársela.',
    },
    {
      tipo: 'necesita',
      desde: 'clausura',
      hacia: 'mover',
      explicacion:
        'El hilo puede durar más que la función que lo crea, y por eso tiene que quedarse con lo que usa.',
    },
    {
      tipo: 'necesita',
      desde: 'manda',
      hacia: 'canal',
      explicacion: 'Por ese extremo salen las formas hacia el otro hilo.',
    },
    {
      tipo: 'alimenta',
      desde: 'canal',
      hacia: 'mientras',
      explicacion: 'Cada vuelta recibe una forma, y se acaba cuando el extremo que envía ya no existe.',
    },
    {
      tipo: 'alimenta',
      desde: 'mientras',
      hacia: 'macro',
      explicacion: 'Le da la forma que acaba de llegar.',
    },
  ],
  recorridos: [
    {
      id: 'una-forma',
      titulo: 'El camino de una forma',
      pasos: [
        { pieza: 'enum', texto: 'El círculo se construye con uno de los dos casos.' },
        { pieza: 'mover', texto: 'El hilo se ha quedado con el extremo por el que se envía.' },
        { pieza: 'manda', texto: 'Lo mete en el canal, y desde aquí ya no es suyo.' },
        { pieza: 'mientras', texto: 'El hilo principal lo saca y le pone nombre.' },
        { pieza: 'match', texto: 'Al pedirle el área, se mira cuál de los dos es y se saca el radio.' },
        { pieza: 'macro', texto: 'Se escribe. Con la caja pasa lo mismo, y después el bucle acaba.' },
      ],
    },
  ],
  fuentes: [{ recurso: INFLUENCIAS, lugar: '«Influences»' }],
};

export default diseccion;
