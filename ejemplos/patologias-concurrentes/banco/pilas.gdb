# Para cada hilo, por dónde va dentro de `transfiere` y de quién son
# los dos cerrojos.
set style enabled off
set print frame-arguments none
define mira
  thread $arg0
  frame function transfiere
  printf "de.cerrojo, del %d. ", de.cerrojo._M_mutex.__data.__owner
  printf "a.cerrojo, del %d.\n\n", a.cerrojo._M_mutex.__data.__owner
end
run
mira 2
mira 3
