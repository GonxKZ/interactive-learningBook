#include <stdio.h>

static const unsigned char puntos[] = {
#embed "puntos.txt" limit(8)
};

int main(void) {
    printf("%zu bytes: %.8s\n", sizeof puntos, puntos);
}
