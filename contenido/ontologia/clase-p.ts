import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'clase-p',
  nombre: 'P',
  ingles: 'P',
  variantes: ['clase P', 'complexity class P'],
  necesidad:
    'Entre los problemas que un ordenador sabe resolver, unos se resuelven en un momento y otros no se acabarían nunca. Hacía falta una raya que no dependiera de la máquina que se tenga delante.',
  definicion:
    'Conjunto de los problemas que se resuelven en un número de pasos que no pasa de una potencia fija del tamaño de la entrada, como `n`, `n²` o `n⁵`.',
  frontera:
    'Estar en P no garantiza que sea rápido. Un algoritmo de `n¹⁰⁰` pasos cumple la definición y no sirve para nada. Y el tamaño de la entrada son sus cifras, así que probar todos los divisores de un número no es un algoritmo polinómico.',
  falsosAmigos: [
    {
      palabra: 'fácil',
      idioma: 'es',
      aclaracion:
        'Se dice «fácil» para abreviar. Quiere decir que hay un algoritmo polinómico, aunque encontrarlo haya costado años.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'clase-np',
      vinculo: 'se-distingue-de',
      explicacion: 'Todo lo que está en P está en NP. Nadie sabe si además son lo mismo.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch08',
      lugar: 'p. 258',
    },
  ],
});
