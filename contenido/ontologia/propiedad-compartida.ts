import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propiedad-compartida',
  nombre: 'propiedad compartida',
  ingles: 'shared ownership',
  variantes: ['propiedad repartida', 'shared ownership'],
  necesidad:
    'A veces no se sabe quién acabará el último con un objeto. Una textura la usan varios personajes, y sobra cuando desaparezca el último, sea cual sea.',
  definicion:
    'Acuerdo en el que un recurso tiene varios dueños y se libera cuando deja de tener alguno. Para saberlo se lleva una cuenta, y el que la deja a cero es quien libera.',
  frontera:
    'La cuenta dice cuántos dueños hay y no quiénes son. Si dos objetos se tienen el uno al otro, ninguno llega a cero aunque no los use nadie más.',
  falsosAmigos: [
    {
      palabra: 'memoria compartida',
      idioma: 'es',
      aclaracion: 'Un trozo de memoria que ven varios procesos. No dice nada de quién la libera.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se lleva la cuenta a mano, y es frecuente en las bibliotecas grandes.' },
    cpp: { como: 'Con `std::shared_ptr`.', codigo: 'auto t = std::make_shared<Textura>();' },
    java: { noExiste: 'El recolector no cuenta. Busca lo que todavía se alcanza.' },
    python: {
      como: 'CPython cuenta las referencias de todos los objetos, y además busca ciclos.',
      codigo: 'sys.getrefcount(x)',
    },
    rust: { como: 'Con `Rc` en un solo hilo y `Arc` entre varios.', codigo: 'let b = Rc::clone(&a);' },
    cuda: { noExiste: 'No la hay en el código de la GPU.' },
  },
  vecinos: [
    { termino: 'propiedad', vinculo: 'es-un', explicacion: 'Es la que tiene varios dueños.' },
    {
      termino: 'propiedad-exclusiva',
      vinculo: 'alternativa-a',
      explicacion: 'Cuesta más y se usa cuando de verdad no hay un último conocido.',
    },
    {
      termino: 'recolector-de-ciclos',
      vinculo: 'se-distingue-de',
      explicacion: 'La cuenta por sí sola no encuentra los ciclos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§20.3.2.2.1, párr. 1' },
    { recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar: '«I.A»' },
  ],
});
