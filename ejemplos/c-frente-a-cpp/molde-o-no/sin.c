#include <stdlib.h>

double *alturas(int cuantas) {
    return malloc(cuantas * sizeof(int));
}
