import type { Escenario, Final } from '../../nucleo/motor.ts';
import { codigo, juntar } from '../comun/lenguaje.ts';
import { explicarFallo, nombreDeError } from './explicar.ts';
import type { Accion, Configuracion, Estado, Fallo } from './tipos.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const lineas = (...escritas: readonly string[]): string => escritas.join('\n');

const fallosDe = ({ estado }: Final<Estado>): readonly Fallo[] => estado.analisis.fallos;
const compila = (final: Final<Estado>): boolean => fallosDe(final).length === 0;
/** «E0502 en la línea 4», con lo que lo explica. */
const porQue = ({ estado }: Final<Estado>): string =>
  estado.analisis.fallos
    .map((fallo) => {
      const banda = estado.analisis.bandas.find(({ id }) => id === fallo.banda) ?? null;
      return `${nombreDeError(fallo.codigo)} en la línea ${fallo.linea}. ${explicarFallo(fallo, banda)}`;
    })
    .join(' ');
const dice = (final: Final<Estado>): string => (compila(final) ? 'compila' : `da ${porQue(final)}`);

/** Cuál de las dos compila: las dos, solo la primera, solo la segunda o ninguna. */
const cualCompila = ([una, otra]: readonly [Final<Estado>, Final<Estado>]): number =>
  compila(una) ? (compila(otra) ? 0 : 1) : compila(otra) ? 2 : 3;

// -------------------------------------------------------------------------------------- Escenas

const nota = (...final: readonly string[]): string =>
  lineas(
    'fn main() {',
    '    let mut nota = String::from("do");',
    '    let ana = &nota;',
    '    let luis = &nota;',
    ...final,
    '}',
  );
const unoEscribe: Escena = {
  id: 'aliasing-xor-mutabilidad',
  titulo: 'Muchos leen o uno escribe',
  invitacion:
    'Ana y Luis leen la misma nota, y después alguien la cambia. En la otra historia solo cambia el orden de dos líneas. Mira dónde acaban las bandas de cada una.',
  configuracion: {
    codigo: nota(
      '    println!("{} {}", ana, luis);',
      '    nota.push_str(" re");',
      '    println!("{}", nota);',
    ),
  },
  comparar: {
    rotulos: ['Leen y luego se cambia', 'Se cambia y luego leen'],
    configuracion: {
      codigo: nota(
        '    nota.push_str(" re");',
        '    println!("{} {}", ana, luis);',
        '    println!("{}", nota);',
      ),
    },
  },
  horizonte: 9,
  fotogramas: [0, 4, 5, 6, 8],
  prediccion: {
    pregunta: '¿Cuál de los dos programas compila?',
    opciones: ['Los dos', 'El primero', 'El segundo', 'Ninguno: `nota` está prestada dos veces'],
    segun: 'las-dos-historias',
    correcta: cualCompila,
    explicacion: ([una, otra]) =>
      `El primero ${dice(una)}${compila(una) ? ', porque cuando se cambia la nota ya no la lee nadie' : ''}. El segundo ${dice(otra)}`,
  },
};

const elVector: Escena = {
  id: 'el-vector-que-crece',
  titulo: 'El vector que crece con alguien dentro',
  invitacion:
    '`primera` señala a la primera bala. Después entra otra bala más, y puede que el vector tenga que mudarse a un sitio mayor.',
  configuracion: {
    codigo: lineas(
      'fn main() {',
      '    let mut balas = vec![3, 5, 8];',
      '    let primera = &balas[0];',
      '    balas.push(13);',
      '    println!("{}", primera);',
      '}',
    ),
  },
  horizonte: 6,
  fotogramas: [0, 3, 4, 5, 6],
  prediccion: {
    pregunta: '¿Qué línea señala `rustc`?',
    opciones: [
      'Ninguna: compila',
      'La 3, donde se presta',
      'La 4, donde se añade',
      'La 5, donde se usa la referencia vieja',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const linea = fallosDe(final)[0]?.linea;
      return linea === undefined ? 0 : linea - 2;
    },
    explicacion: ([final]) =>
      `Da ${porQue(final)} En C++ este mismo programa compila, y si el vector se muda, \`primera\` se queda señalando a memoria ya liberada. El error se vería al leerla en la línea 5, o no se vería. \`rustc\` lo corta donde empieza.`,
  },
};

const ULTIMO_USO = lineas(
  'fn main() {',
  '    let mut puntos = vec![1, 2, 3];',
  '    let ultimo = &puntos[2];',
  '    println!("{}", ultimo);',
  '    puntos.push(4);',
  '    println!("{}", puntos.len());',
  '}',
);
const nll: Escena = {
  id: 'nll-ultimo-uso',
  titulo: 'Dónde acaba de verdad un préstamo',
  invitacion:
    'El programa es el mismo en las dos historias. A la izquierda, cada préstamo acaba en su último uso. A la derecha dura hasta la llave, como hacía `rustc` antes de 2018.',
  configuracion: { codigo: ULTIMO_USO },
  comparar: {
    rotulos: ['Hasta el último uso', 'Hasta la llave'],
    configuracion: { codigo: ULTIMO_USO, reglas: 'llaves' },
  },
  horizonte: 7,
  fotogramas: [0, 3, 4, 5, 7],
  prediccion: {
    pregunta: '¿Con qué reglas compila el programa?',
    opciones: ['Con las dos', 'Solo con las de ahora', 'Solo con las de antes', 'Con ninguna'],
    segun: 'las-dos-historias',
    correcta: cualCompila,
    explicacion: ([una, otra]) =>
      `Con las de ahora ${dice(una)}, porque el préstamo acaba en la línea ${una.estado.analisis.bandas[0]?.hasta ?? 0}. Con las de antes ${dice(otra)} El programa no ha cambiado y era igual de seguro. Lo que ha mejorado es la cuenta.`,
  },
};

const colgante: Escena = {
  id: 'prestamo-colgante',
  titulo: 'La referencia que sobrevive a su dueño',
  invitacion:
    '`mayor` nace fuera del bloque y señala a algo que nace dentro. Sigue la banda y mira dónde se cierra la llave.',
  configuracion: {
    codigo: lineas(
      'fn main() {',
      '    let mayor;',
      '    {',
      '        let puntos = vec![7, 2, 9];',
      '        mayor = &puntos[2];',
      '    }',
      '    println!("{}", mayor);',
      '}',
    ),
  },
  horizonte: 8,
  fotogramas: [0, 5, 6, 7],
  prediccion: {
    pregunta: '¿En qué línea se descubre que algo va mal?',
    opciones: [
      'En la 5, al prestar',
      'En la 6, cuando se cierra el bloque',
      'En la 7, al leer `mayor`',
      'En ninguna: compila',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const seVe = fallosDe(final)[0]?.seVe;
      return seVe === undefined ? 3 : seVe - 5;
    },
    explicacion: ([final]) =>
      `Da ${porQue(final)} \`rustc\` señala la línea del préstamo, que es la que hay que cambiar, y el choque ocurre en la llave.`,
  },
};

const devolver = (firma: string, valor: string): string =>
  lineas(
    `fn saludo${firma} {`,
    '    let texto = String::from("hola");',
    `    ${valor}`,
    '}',
    '',
    'fn main() {',
    '    println!("{}", saludo());',
    '}',
  );
const devolverLoQueMuere: Escena = {
  id: 'devolver-lo-que-se-muere',
  titulo: 'Devolver lo que se muere',
  invitacion:
    'Una función crea un texto y devuelve una referencia a él. En la otra historia devuelve el texto entero. Fíjate en qué le pasa a `texto` al cerrarse la llave.',
  configuracion: { codigo: devolver("<'a>() -> &'a String", '&texto') },
  comparar: {
    rotulos: ['Devuelve una referencia', 'Devuelve el texto'],
    configuracion: { codigo: devolver('() -> String', 'texto') },
  },
  horizonte: 7,
  fotogramas: [0, 2, 3, 4, 7],
  prediccion: {
    pregunta: '¿Cuál de las dos funciones compila?',
    opciones: [
      'Las dos',
      'La que devuelve la referencia, que copia menos',
      'La que devuelve el texto',
      'Ninguna: `texto` muere en las dos',
    ],
    segun: 'las-dos-historias',
    correcta: cualCompila,
    explicacion: ([una, otra]) =>
      `La primera ${dice(una)} La segunda ${dice(otra)}, porque el texto se muda a quien llamó y no queda nada que destruir en la llave. Mudarlo no copia las letras, solo el puntero, la longitud y la capacidad.`,
  },
};

const firmaQueFalta: Escena = {
  id: 'de-cual-de-las-dos',
  titulo: 'De cuál de las dos sale',
  invitacion:
    'La función devuelve una de las dos referencias que recibe. Quien la llame solo verá la primera línea, y con ella tiene que saber cuánto le dura el resultado.',
  configuracion: {
    codigo: lineas(
      'fn mayor(a: &i32, b: &i32) -> &i32 {',
      '    if *a > *b {',
      '        return a;',
      '    }',
      '    b',
      '}',
    ),
  },
  comparar: {
    rotulos: ['Sin decirlo', "Con `'a`"],
    configuracion: {
      codigo: lineas(
        "fn mayor<'a>(a: &'a i32, b: &'a i32) -> &'a i32 {",
        '    if *a > *b {',
        '        return a;',
        '    }',
        '    b',
        '}',
      ),
    },
  },
  horizonte: 6,
  fotogramas: [0, 1, 3, 6],
  prediccion: {
    pregunta: '¿Cuál de las dos funciones compila?',
    opciones: [
      'Las dos',
      'La primera: siempre devuelve una de las dos',
      "La que lleva escrito `'a`",
      'Ninguna: no se sabe cuál devuelve hasta que se ejecuta',
    ],
    segun: 'las-dos-historias',
    correcta: cualCompila,
    explicacion: ([una, otra]) =>
      `La primera ${dice(una)} La segunda ${dice(otra)}: el resultado dura mientras duren \`a\` y \`b\`, y quien la llama lo sabe sin mirar dentro.`,
  },
};

const mudanza = (paso: string): string =>
  lineas(
    'fn guardar(texto: String) {',
    '    println!("{}", texto);',
    '}',
    '',
    'fn main() {',
    '    let carta = String::from("hola");',
    `    guardar(${paso});`,
    '    println!("{}", carta);',
    '}',
  );
const seHaMudado: Escena = {
  id: 'se-ha-mudado',
  titulo: 'Se ha mudado',
  invitacion:
    '`guardar` recibe la carta, y `main` la quiere leer después. En la otra historia recibe una copia.',
  configuracion: { codigo: mudanza('carta') },
  comparar: {
    rotulos: ['Se entrega', 'Se entrega una copia'],
    configuracion: { codigo: mudanza('carta.clone()') },
  },
  horizonte: 8,
  fotogramas: [0, 5, 6, 7, 8],
  prediccion: {
    pregunta: '¿Cuál de los dos programas compila?',
    opciones: ['Los dos', 'El que entrega la carta', 'El que entrega una copia', 'Ninguno'],
    segun: 'las-dos-historias',
    correcta: cualCompila,
    explicacion: ([una, otra]) =>
      `El primero ${dice(una)} Si \`main\` siguiera usando la carta, al final la destruirían los dos. El segundo ${dice(otra)}: hay dos textos, y cada uno tiene su dueño.`,
  },
};

const unaVuelta: Escena = {
  id: 'se-muda-en-la-primera-vuelta',
  titulo: 'La segunda vuelta la encuentra vacía',
  invitacion:
    'La línea que entrega el aviso está escrita una sola vez y se ejecuta tres. Sigue la flecha que vuelve arriba.',
  configuracion: {
    codigo: lineas(
      'fn enviar(aviso: String) {',
      '    println!("{}", aviso);',
      '}',
      '',
      'fn main() {',
      '    let aviso = String::from("fuego");',
      '    let mut veces = 0;',
      '    while veces < 3 {',
      '        enviar(aviso);',
      '        veces += 1;',
      '    }',
      '}',
    ),
  },
  horizonte: 11,
  fotogramas: [0, 6, 8, 11],
  prediccion: {
    pregunta: '¿Qué dice `rustc` de la línea 9?',
    opciones: [
      'Nada: solo hay una entrega',
      'E0382, porque puede volver a pasar por ella con `aviso` vacío',
      'E0505, porque `aviso` está prestado',
    ],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const cual = fallosDe(final)[0]?.codigo;
      return cual === undefined ? 0 : cual === 'E0382' ? 1 : 2;
    },
    explicacion: ([final]) =>
      `Da ${porQue(final)} La comprobación no cuenta vueltas. Le basta con que haya un camino que pase dos veces.`,
  },
};

const longitud = (linea: string): string =>
  lineas(
    'fn repetir(v: &mut Vec<usize>, n: usize) {',
    '    v.push(n);',
    '}',
    '',
    'fn main() {',
    '    let mut v = vec![1, 1];',
    `    ${linea}`,
    '    println!("{}", v.len());',
    '}',
  );
const dosFases: Escena = {
  id: 'reservar-antes-de-cambiar',
  titulo: 'Reservar no es cambiar',
  invitacion:
    'Las dos líneas quieren hacer lo mismo, añadir a `v` su propia longitud. En la primera, el préstamo exclusivo lo pone el punto. En la segunda está escrito a mano.',
  configuracion: { codigo: longitud('v.push(v.len());') },
  comparar: {
    rotulos: ['`v.push(v.len())`', '`repetir(&mut v, v.len())`'],
    configuracion: { codigo: longitud('repetir(&mut v, v.len());') },
  },
  horizonte: 8,
  fotogramas: [0, 5, 6, 8],
  prediccion: {
    pregunta: '¿Cuál de las dos compila?',
    opciones: [
      'Las dos',
      'La del punto',
      'La del `&mut` escrito',
      'Ninguna: `v` se lee mientras está prestado',
    ],
    segun: 'las-dos-historias',
    correcta: cualCompila,
    explicacion: ([una, otra]) =>
      `La primera ${dice(una)}: el préstamo que pone el punto se reserva al empezar y no cuenta como exclusivo hasta que se entra en \`push\`, y entre tanto se puede leer. La segunda ${dice(otra)} Un \`&mut\` escrito a mano es exclusivo desde que se escribe.`,
  },
};

const dosCampos: Escena = {
  id: 'dos-campos-a-la-vez',
  titulo: 'Dos campos a la vez',
  invitacion:
    'Dos préstamos exclusivos de la misma nave, en vigor a la vez. Mira qué presta cada uno. Luego cambia una de las líneas para que los dos pidan el mismo campo.',
  configuracion: {
    codigo: lineas(
      'struct Nave { vida: i32, escudo: i32 }',
      '',
      'fn main() {',
      '    let mut nave = Nave { vida: 3, escudo: 5 };',
      '    let a = &mut nave.vida;',
      '    let b = &mut nave.escudo;',
      '    *a -= 1;',
      '    *b -= 1;',
      '    println!("{} {}", nave.vida, nave.escudo);',
      '}',
    ),
  },
  horizonte: 9,
  fotogramas: [0, 4, 5, 7, 9],
  prediccion: {
    pregunta: '¿Qué dice `rustc` de esos dos préstamos exclusivos?',
    opciones: ['Compila', 'E0499 en la línea 6: `nave` ya está prestada', 'E0502 en la línea 9, al leerla'],
    segun: 'esta-historia',
    correcta: ([final]) => {
      const cual = fallosDe(final)[0]?.codigo;
      return cual === undefined ? 0 : cual === 'E0499' ? 1 : 2;
    },
    explicacion: ([final]) => {
      const sitios = final.estado.analisis.bandas.map(({ sitio }) => codigo(sitio));
      return compila(final)
        ? `Compila. Lo prestado es ${juntar(sitios)}, que son sitios distintos de la memoria. Con dos elementos de un vector no se puede hacer así, porque \`v[i]\` presta el vector entero.`
        : `Da ${porQue(final)}`;
    },
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Tu propio programa',
  invitacion:
    'Escribe lo que quieras dentro del trozo de Rust que entiende la mesa. Sube y baja líneas, cámbialas, y busca el arreglo más pequeño que lo haga compilar.',
  configuracion: {
    codigo: lineas(
      'struct Jugador { nombre: String, puntos: i32 }',
      '',
      "fn mejor<'a>(a: &'a Jugador, b: &'a Jugador) -> &'a Jugador {",
      '    if a.puntos > b.puntos {',
      '        return a;',
      '    }',
      '    b',
      '}',
      '',
      'fn main() {',
      '    let mut ana = Jugador { nombre: String::from("Ana"), puntos: 7 };',
      '    let luis = Jugador { nombre: String::from("Luis"), puntos: 9 };',
      '    let gana = mejor(&ana, &luis);',
      '    ana.puntos += 5;',
      '    println!("{}", gana.nombre);',
      '    println!("{}", ana.nombre);',
      '}',
    ),
  },
  horizonte: 15,
  fotogramas: [0, 11, 12, 13, 15],
};

export const escenas: readonly [Escena, ...Escena[]] = [
  unoEscribe,
  elVector,
  nll,
  colgante,
  devolverLoQueMuere,
  firmaQueFalta,
  seHaMudado,
  unaVuelta,
  dosFases,
  dosCampos,
  libre,
];
