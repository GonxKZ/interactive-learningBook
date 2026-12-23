#include <stdio.h>
#include <string.h>

/* Una línea de un directorio de los primeros UNIX: un número de dos bytes y catorce letras. */
static const char del_disco[16] = {42, 0, 'n', 'o', 't', 'a', 's'};

// region: c
struct entrada {
  short inodo;
  char nombre[14];
};
// endregion

// region: nb
/* Lo que harían las reglas de NB. El nombre es una celda que guarda dónde están las letras. */
struct entrada_en_nb {
  short inodo;
  short nombre;
};
// endregion

int main(void) {
  struct entrada e;
  memcpy(&e, del_disco, sizeof e);
  printf("en C:  %zu bytes, inodo %d, nombre «%s»\n", sizeof e, e.inodo, e.nombre);

  struct entrada_en_nb v;
  memcpy(&v, del_disco, sizeof v);
  printf("en NB: el puntero al nombre valdría %d, que son las letras «%.2s»\n", v.nombre,
         (const char *)&v.nombre);

  // region: decae
  char nombre[14] = "notas";
  char *p = nombre;
  printf("nombre mide %zu bytes, y nombre + 0, %zu\n", sizeof nombre, sizeof(nombre + 0));
  printf("nombre[2] y *(p + 2): %c %c\n", nombre[2], *(p + 2));
  // endregion
}
