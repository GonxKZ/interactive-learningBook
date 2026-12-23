import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const TEXTO = `module;
#include <cmath>

export module fisica;

constexpr float GRAVEDAD = 9.8f;

export struct Particula { float y = 0, vy = 0; };
export void avanza(Particula &p, float dt);
`;

/** De una columna a la que va justo detrás de la última, y a veces hasta otra línea. */
const de = (linea: number, columna: number, columnaFinal: number, lineaFinal = linea): Tramo => ({
  linea,
  columna,
  lineaFinal,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-interfaz-de-un-modulo',
  titulo: 'La interfaz de un módulo de C++',
  pregunta: '¿Qué verá de este archivo quien escriba `import fisica;`?',
  gramatica: 'cpp',
  texto: TEXTO,
  seLee:
    'Antes de empezar el módulo se incluye cmath. Empieza la interfaz del módulo fisica. GRAVEDAD es una constante suya que no sale de él. Ofrece a los demás el tipo Particula y la función avanza, que está hecha en otro archivo.',
  tramos: {
    fragmento: [de(1, 1, 17, 2)],
    'fragmento/marca': [de(1, 1, 8)],
    'fragmento/include': [de(2, 1, 17)],
    declaracion: [de(4, 1, 22)],
    'declaracion/export': [de(4, 1, 7)],
    'declaracion/nombre': [de(4, 15, 21)],
    gravedad: [de(6, 1, 33)],
    particula: [de(8, 1, 50)],
    'particula/export': [de(8, 1, 7)],
    avanza: [de(9, 1, 44)],
    'avanza/export': [de(9, 1, 7)],
  },
  piezas: [
    {
      id: 'fragmento',
      padre: null,
      nombre: 'El fragmento global del módulo',
      ingles: 'global module fragment',
      categoria: 'norma',
      queEs: 'Lo que hay entre `module;` y la declaración del módulo. Es el sitio de los `#include`.',
      porQue:
        'Lo que se incluye aquí se puede usar dentro del módulo sin que pase a ser suyo. `std::hypot` sigue siendo de la biblioteca.',
      sinElla:
        'Con el `#include` debajo de `export module`, todo lo de `<cmath>` quedaría declarado como parte de `fisica`.',
      cita: { recurso: NORMA, lugar: '§10.4' },
    },
    {
      id: 'fragmento/marca',
      padre: 'fragmento',
      nombre: '`module;`',
      categoria: 'norma',
      queEs: 'Avisa de que este archivo es de un módulo, aunque todavía no diga de cuál.',
      porQue: 'Quien lee tiene que saberlo antes de encontrarse con el primer `#include`.',
      sinElla:
        'La declaración del módulo tendría que ser lo primero del archivo, y no habría dónde poner los `#include`.',
      cita: { recurso: NORMA, lugar: '§10.4' },
    },
    {
      id: 'fragmento/include',
      padre: 'fragmento',
      nombre: '`#include <cmath>`',
      categoria: 'norma',
      queEs: 'La cabecera de siempre, pegada como texto.',
      porQue: 'La biblioteca se puede seguir usando sin que la hayan convertido en módulo.',
      detalle: [
        'Quien importe `fisica` no podrá escribir `std::hypot` por eso. Tendrá que incluir `<cmath>` él.',
      ],
      termino: 'cabecera',
    },
    {
      id: 'declaracion',
      padre: null,
      nombre: 'La declaración del módulo',
      ingles: 'module declaration',
      categoria: 'norma',
      queEs: 'Dice a qué módulo pertenece todo lo que viene debajo.',
      porQue: 'Varios archivos pueden formar un módulo, y se juntan por este nombre.',
      sinElla: 'Sería un archivo corriente, y en él no se puede escribir `export`.',
      termino: 'modulo',
      cita: { recurso: NORMA, lugar: '§10.1' },
    },
    {
      id: 'declaracion/export',
      padre: 'declaracion',
      nombre: 'El `export` de delante',
      categoria: 'norma',
      queEs: 'Hace de este archivo la interfaz.',
      porQue: 'De los archivos del módulo, uno dice qué se ofrece a los de fuera.',
      sinElla:
        '`module fisica;` a secas es una unidad de implementación. Ve todo lo de la interfaz y no puede ofrecer nada.',
      cita: { recurso: NORMA, lugar: '§10.1, párr. 2 y 8' },
    },
    {
      id: 'declaracion/nombre',
      padre: 'declaracion',
      nombre: '`fisica`',
      ingles: 'module name',
      categoria: 'norma',
      queEs: 'El nombre con el que se importa.',
      porQue: 'Se busca por él, y no por el nombre del archivo.',
      detalle: [
        'Puede llevar puntos, como `motor.fisica`. Es solo un nombre más largo y no crea ninguna jerarquía.',
      ],
      cita: { recurso: '06-2026-clang-standard-cpp-modules', lugar: '«Module and module unit»' },
    },
    {
      id: 'gravedad',
      padre: null,
      nombre: '`GRAVEDAD`, sin `export`',
      categoria: 'norma',
      queEs: 'Una constante que solo se puede nombrar desde los archivos de `fisica`.',
      porQue: 'La usa `avanza` por dentro. Si un día cambia de nombre, nadie de fuera se entera.',
      detalle: ['En una cabecera la vería todo el que la incluyera.'],
    },
    {
      id: 'particula',
      padre: null,
      nombre: 'El tipo que se ofrece',
      categoria: 'norma',
      queEs: 'Una `struct` corriente con `export` delante.',
      porQue: 'Quien importa necesita saber cuánto ocupa y qué campos tiene para poder crear una.',
      sinElla: 'La función de debajo pediría algo que nadie de fuera podría nombrar.',
    },
    {
      id: 'particula/export',
      padre: 'particula',
      nombre: '`export`',
      categoria: 'norma',
      queEs: 'Deja que se nombre `Particula` desde fuera.',
      porQue: 'Se decide de uno en uno. Lo que no lo lleva se queda dentro.',
      cita: { recurso: NORMA, lugar: '§10.2' },
    },
    {
      id: 'avanza',
      padre: null,
      nombre: 'La función que se ofrece',
      categoria: 'norma',
      queEs: 'Una declaración sin cuerpo. El cuerpo está en `fisica.cpp`, que empieza por `module fisica;`.',
      porQue:
        'Si cambian sus cuentas, la interfaz no cambia, y no hay que volver a compilar a quien la importa.',
      sinElla: 'El módulo ofrecería un tipo y nada que hacer con él.',
    },
    {
      id: 'avanza/export',
      padre: 'avanza',
      nombre: '`export`',
      categoria: 'norma',
      queEs: 'Lo mismo que en `Particula`.',
      porQue: 'En `fisica.cpp`, donde está el cuerpo, ya no se repite.',
      cita: { recurso: NORMA, lugar: '§10.2' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'fragmento',
      hacia: 'declaracion',
      explicacion: 'Lo de arriba no es del módulo, y lo de abajo sí.',
    },
    {
      tipo: 'necesita',
      desde: 'fragmento/include',
      hacia: 'fragmento/marca',
      explicacion: 'Sin `module;` no podría ir delante de la declaración.',
    },
    {
      tipo: 'controla',
      desde: 'declaracion/export',
      hacia: 'declaracion/nombre',
      explicacion: 'Dice cuál de los archivos con este nombre es la interfaz.',
    },
    {
      tipo: 'posee',
      desde: 'declaracion',
      hacia: 'gravedad',
      explicacion: 'Es del módulo y no sale de él.',
    },
    {
      tipo: 'posee',
      desde: 'declaracion',
      hacia: 'particula',
      explicacion: 'También es del módulo, aunque la vean los demás.',
    },
    {
      tipo: 'necesita',
      desde: 'avanza',
      hacia: 'particula',
      explicacion: 'Para llamarla hace falta tener una `Particula`.',
    },
    {
      tipo: 'controla',
      desde: 'particula/export',
      hacia: 'particula',
      explicacion: 'Decide que se pueda nombrar fuera.',
    },
    {
      tipo: 'controla',
      desde: 'avanza/export',
      hacia: 'avanza',
      explicacion: 'Decide que se pueda llamar desde fuera.',
    },
  ],
  recorridos: [
    {
      id: 'de-arriba-abajo',
      titulo: 'Como lo lee el compilador',
      pasos: [
        { pieza: 'fragmento/marca', texto: 'Es un archivo de un módulo.' },
        { pieza: 'fragmento/include', texto: 'Pega `<cmath>`, que no será suyo.' },
        { pieza: 'declaracion/nombre', texto: 'Desde aquí, todo es de `fisica`.' },
        { pieza: 'gravedad', texto: 'Una constante para uso interno.' },
        { pieza: 'particula', texto: 'Un tipo que se ofrece.' },
        { pieza: 'avanza', texto: 'Y una función, que está hecha en otra parte.' },
      ],
    },
    {
      id: 'lo-que-sale',
      titulo: 'Lo que ve quien importa',
      pasos: [
        { pieza: 'declaracion/export', texto: 'Este es el archivo que manda hacia fuera.' },
        { pieza: 'particula/export', texto: 'Puede crear partículas.' },
        { pieza: 'avanza/export', texto: 'Y puede hacerlas avanzar. Nada más.' },
      ],
    },
  ],
  fuentes: [
    { recurso: NORMA, lugar: '§10' },
    { recurso: '06-2026-clang-standard-cpp-modules', lugar: '«Background and terminology»' },
  ],
};

export default diseccion;
