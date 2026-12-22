/**
 * Un mito de prueba, con un contraejemplo que se ha ejecutado de verdad (`ejemplos/_modelos/`). No sale en
 * ninguna página del libro: el mito 10 lo escribe el capítulo que lo desmiente.
 */
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import { definirMito } from '#dominio/mitos/mito.ts';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';

export const mitoDePrueba = definirMito({
  id: 10,
  creencia: 'En Java los objetos se pasan por referencia',
  porQueConvence:
    'Le das un objeto a un método, el método lo cambia y al volver lo encuentras cambiado. Con un entero no pasa.',
  reto: {
    situacion: '`cambiar` recibe el saludo, le añade una palabra y después asigna a `texto` un objeto nuevo.',
    pregunta: '¿Qué imprime `main`?',
    opciones: [
      {
        texto: '`otro`',
        razonamiento:
          'Es lo que pasaría si `texto` fuera otro nombre de la variable `saludo`: al asignarle un objeto nuevo, `saludo` también cambiaría.',
        ocurriria: { clase: 'exito', salida: { contiene: 'otro' } },
      },
      {
        texto: '`hola mundo`',
        razonamiento:
          '`texto` empieza siendo una copia de la referencia que hay en `saludo`. Las dos llevan al mismo objeto, hasta que a una le das otro.',
        ocurriria: { clase: 'exito', salida: { contiene: 'hola mundo' } },
      },
      {
        texto: '`hola`',
        razonamiento:
          'Es lo que pasaría si Java copiara el objeto entero al llamar: `append` cambiaría la copia.',
        ocurriria: { clase: 'exito', salida: { patron: '^hola$' } },
      },
    ],
  },
  contraejemplo: { ejemplo: '_modelos/referencias-en-java', paso: 'ejecutar' },
  queHaPasado:
    'Al llamar a `cambiar`, el valor de `saludo` se copia en `texto`. Ese valor es una referencia, así que `append` cambia el único objeto que hay y `main` lo nota. La asignación de después solo cambia lo que guarda `texto`, y `main` no se entera.',
  verdad: 'Java copia siempre el valor del argumento, y el valor de una variable de clase es una referencia',
  dondeSeRompe:
    'Cambiar el objeto y cambiar la variable parecen lo mismo hasta que asignas algo al parámetro. Con un paso por referencia de verdad, como el `&` de C++, esa asignación llegaría a la variable de quien llama.',
  citas: [
    { recurso: '09-2026-jls27', lugar: '§8.4.1' },
    { recurso: '09-2026-jls27', lugar: '§4.3.1' },
  ],
});

/** La especificación de Java, copiada del catálogo como las demás obras de prueba. */
export const JLS: Recurso = {
  id: '09-2026-jls27',
  titulo: 'The Java Language Specification, Java SE 27 Edition',
  autores: [
    'James Gosling',
    'Bill Joy',
    'Guy Steele',
    'Gilad Bracha',
    'Alex Buckley',
    'Daniel Smith',
    'Gavin Bierman',
  ],
  anio: 2026,
  anioOriginal: 1996,
  tipo: 'especificacion',
  carpeta: '09_paradigmas_java_gc_y_python',
  temas: ['java', 'jls', 'pass-by-value', 'generics', 'jmm'],
  nivel: 'consulta',
  url: 'https://docs.oracle.com/javase/specs/jls/se27/jls27.pdf',
  archivo: {
    ruta: '09_paradigmas_java_gc_y_python/especificaciones_y_manuales/java/2026_jls27.pdf',
    sha256: 'd8e2cb65bce871ce9e6c6b77bd019d1e8011177e2926690638f70757a58c4f55',
    bytes: 5_334_645,
    formato: 'pdf',
    paginas: 892,
  },
  acceso: 'documentacion-oficial',
  licencia: 'Oracle Java SE Specification',
  familiaDeLicencia: 'Official Standards / Vendor Docs',
  porQueEsencial:
    'La norma del lenguaje Java: objetos y referencias, paso de argumentos y modelo de memoria.',
  resumen: 'La especificación completa de Java SE 27, edición de 2026.',
  idioma: 'en',
  copiaDe: null,
  prerrequisitos: [],
  relacionados: [],
  hiperaristas: [],
  hitos: [],
  rutas: [],
};

/** Los resultados guardados del repositorio, leídos y comprobados como los lee el libro. */
export const evidenciaDelRepositorio = abrirEvidencia();
