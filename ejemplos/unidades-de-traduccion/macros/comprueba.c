#include <stdio.h>

#define COMPRUEBA(condicion) \
    ((condicion) ? (void)0   \
                 : (void)printf("%s:%d: no se cumple %s\n", \
                                __FILE__, __LINE__, #condicion))

int main(void) {
    float y = -0.5f;
    COMPRUEBA(y < 10);
    COMPRUEBA(y >= 0);
}
