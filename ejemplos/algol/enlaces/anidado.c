#include <stdio.h>

// region: activacion
/* Lo que hay que apuntar cada vez que se entra en un procedimiento. */
struct activacion {
  const char *de;
  const struct activacion *control; /* quien ha llamado, que es adonde se vuelve */
  const struct activacion *acceso;  /* la del bloque que lo contiene en el texto */
  int n;
};

/* Un procedimiento que se pasa como argumento: su código y la activación en la que se declaró. */
struct procedimiento {
  void (*codigo)(const struct activacion *control, const struct activacion *acceso);
  const struct activacion *acceso;
};
// endregion

// region: escribe
static void escribe(const struct activacion *control, const struct activacion *acceso) {
  const struct activacion yo = {.de = "escribe", .control = control, .acceso = acceso};
  /* `n` no es suya. Está en la activación de `baja` a la que lleva el enlace de acceso. */
  int n = yo.acceso->n;
  printf("%d   llamada por %s con n = %d, escrita dentro de %s con n = %d\n", n, yo.control->de,
         yo.control->n, yo.acceso->de, yo.acceso->n);
}
// endregion

static void nada(const struct activacion *control, const struct activacion *acceso) {
  (void)control;
  (void)acceso;
}

// region: baja
static void baja(const struct activacion *control, const struct activacion *acceso, int n,
                 struct procedimiento hazlo) {
  const struct activacion yo = {"baja", control, acceso, n};
  if (n == 1) {
    hazlo.codigo(&yo, hazlo.acceso);
    escribe(&yo, &yo);
  } else {
    baja(&yo, yo.acceso, n - 1, (struct procedimiento){escribe, &yo});
  }
}
// endregion

int main(void) {
  const struct activacion programa = {.de = "programa"};
  baja(&programa, &programa, 3, (struct procedimiento){nada, &programa});
}
