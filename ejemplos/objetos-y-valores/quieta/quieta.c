#include <stdio.h>
#include <string.h>

struct particula {
    double x;
    double v;
};

int main(void) {
    struct particula antes = {2.0, 0.0};
    struct particula despues = antes;
    despues.v = -despues.v;

    printf("misma x: %d\n", despues.x == antes.x);
    printf("misma v: %d\n", despues.v == antes.v);
    int diferencia = memcmp(&despues, &antes, sizeof antes);
    printf("mismos bytes: %d\n", diferencia == 0);
}
