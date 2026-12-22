#include "mensajes.h"
#include <stdio.h>

void entregar(int conexion, const char *texto, int letras) {
    printf("conexión %d: %.*s\n", conexion, letras, texto);
}
