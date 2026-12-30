import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'optimizacion-del-valor-devuelto',
  nombre: 'optimización del valor devuelto con nombre',
  ingles: 'named return value optimization',
  variantes: [
    'optimización del valor devuelto',
    'NRVO',
    'RVO',
    'named return value optimization',
    'return value optimization',
  ],
  necesidad:
    'Una función prepara un objeto grande en una variable, línea a línea, y lo devuelve al final. Copiarlo al salir sería hacer el trabajo dos veces.',
  definicion:
    'Construir una variable local en el sitio que ha preparado quien llama, de modo que `return e;` no tenga nada que hacer. Es la [[elision-de-copia|elisión]] de un objeto que tiene nombre.',
  frontera:
    'Es un permiso y no una obligación. No se puede con un parámetro, con otro tipo ni con `return std::move(e)`, y si hay dos variables candidatas el compilador suele renunciar. Entonces el objeto se mueve.',
  falsosAmigos: [
    {
      palabra: 'RVO',
      idioma: 'en',
      aclaracion: 'Se usa para las dos, la de un objeto sin nombre, que hoy es obligatoria, y esta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'elision-de-copia',
      vinculo: 'es-un',
      explicacion: 'Es la que se aplica a una variable con nombre.',
    },
    {
      termino: 'constructor-de-movimiento',
      vinculo: 'presupone',
      explicacion: 'Es lo que se usa cuando no se puede.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.9.6, párr. 1.1' }],
});
