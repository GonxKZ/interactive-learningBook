#include <stdio.h>
#include "motor.h"

int main() {
    fprintf(stderr, "ha arrancado\n");
    printf("en 2 s cae %.2f m\n", caida(2));
}
