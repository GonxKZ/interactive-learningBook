import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compilacion-escalonada',
  nombre: 'compilación escalonada',
  ingles: 'tiered compilation',
  variantes: ['compilación por niveles', 'niveles de compilación', 'tiered compilation', 'tiered'],
  necesidad:
    'Compilar bien un método lleva tiempo, y la mayoría se ejecutan pocas veces. Si se compila todo a conciencia, el programa tarda en arrancar. Si se interpreta todo, va siempre despacio.',
  definicion:
    'Empezar a ejecutar un método de la manera más barata de preparar y pasarlo a otras mejores según se va viendo que se usa mucho.',
  frontera:
    'Un método no recorre siempre todos los escalones. HotSpot se salta el último si no hay nada que ganar, y puede bajar de él al intérprete cuando el código compilado deja de valer.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nivel-de-optimizacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Ese lo elige quien compila, una vez y para todo el archivo. Los escalones los elige la máquina virtual, método a método y mientras el programa corre.',
    },
    {
      termino: 'reemplazo-en-pila',
      vinculo: 'se-implementa-con',
      explicacion: 'Permite subir de escalón a un método que está a la mitad.',
    },
    {
      termino: 'despacho-de-bytecode',
      vinculo: 'presupone',
      explicacion: 'El primer escalón es un intérprete.',
    },
  ],
  citas: [
    { recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler', lugar: '§2' },
    { recurso: '09-2008-kotzmann-et-al-hotspot-client-compiler-taco08', lugar: '§1.1, p. 7:3' },
  ],
});
