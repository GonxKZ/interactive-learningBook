#include <arm_acle.h>

char *etiqueta(char *bloque) {
    char *puntero = __arm_mte_create_random_tag(bloque, 0);
    __arm_mte_set_tag(puntero);
    return puntero;
}

char lee(const char *puntero) {
    return *puntero;
}
