#include "semaforo.h"
#include <stdio.h>

int main(void) {
    static const Evento llegan[] = {TIEMPO, AVERIA, TIEMPO, TIEMPO, REPARADO, TIEMPO, AVERIA, REPARADO};
    static const char *nombres[EVENTOS] = {"tiempo     ", "avería     ", "reparado   "};
    Estado estado = VERDE;
    printf("al empezar  %s\n", luces(estado));
    for (int i = 0; i < (int)(sizeof llegan / sizeof llegan[0]); i++) {
        estado = siguiente(estado, llegan[i]);
        printf("%s %s\n", nombres[llegan[i]], luces(estado));
    }
}
