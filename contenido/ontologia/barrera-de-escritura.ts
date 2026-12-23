import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrera-de-escritura',
  nombre: 'barrera de escritura',
  ingles: 'write barrier',
  variantes: ['barreras de escritura', 'write barrier', 'store barrier', 'store check'],
  necesidad:
    'El recolector necesita enterarse de que una referencia ha cambiado, y quien la cambia es el programa, que no le avisa.',
  definicion:
    'Unas pocas instrucciones que el compilador añade cada vez que el programa guarda una referencia en un objeto, para dejarle nota al recolector.',
  frontera:
    'Se ejecuta aunque no haya ninguna recogida en marcha. No hace falta al guardar números ni al cambiar variables locales, porque la pila se mira entera en cada recogida.',
  falsosAmigos: [
    {
      palabra: 'barrera',
      idioma: 'es',
      aclaracion:
        'Las barreras de memoria ordenan lo que ven los demás hilos. Esta no ordena nada ni detiene a nadie. Solo apunta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa trata del orden entre hilos, y la de escritura, de avisar al recolector.',
    },
    {
      termino: 'mutador',
      vinculo: 'parte-de',
      explicacion: 'La ejecuta el programa, con su tiempo.',
    },
    {
      termino: 'tabla-de-tarjetas',
      vinculo: 'se-implementa-con',
      explicacion: 'Es donde suele dejar la nota.',
    },
  ],
  citas: [
    { recurso: '09-1993-holzle-fast-write-barrier-generational-gc', lugar: '«Introduction», p. 1' },
    { recurso: '09-2019-shipilev-quark-13-intergenerational-barriers', lugar: '«Theory»' },
  ],
});
