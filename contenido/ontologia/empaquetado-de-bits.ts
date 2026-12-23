import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'empaquetado-de-bits',
  nombre: 'empaquetado de bits',
  ingles: 'bit packing',
  variantes: ['bit packing', 'binary packing', 'enteros empaquetados'],
  necesidad:
    'Un array de enteros de 32 bits con números menores que 100 gasta casi todo el sitio en ceros, y leer esos ceros de la memoria también cuesta.',
  definicion:
    'Guardar una serie de enteros con los mismos bits para todos, los justos para el mayor, uno detrás de otro y sin dejar huecos.',
  frontera:
    'Un solo número grande obliga a gastar más bits en todos. Por eso se hace por bloques, y cada bloque lleva apuntado cuántos usa.',
  falsosAmigos: [
    {
      palabra: 'packed',
      idioma: 'en',
      aclaracion:
        'En `packed struct` se quitan los huecos entre los campos, y cada uno sigue ocupando bytes enteros. En los nombres de las instrucciones de x86, *packed* quiere decir vectorial.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'campo-de-bits',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un campo de bits es una parte con nombre dentro de una estructura. Aquí hay un array entero, y el tamaño se decide mirando los datos.',
    },
    {
      termino: 'desplazamiento-de-bits',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada número se saca desplazando la palabra en la que está y borrando lo que sobra.',
    },
  ],
  citas: [{ recurso: 'lemire-boytsov-2015-simd-int', lugar: '§2.6 y §4' }],
});
