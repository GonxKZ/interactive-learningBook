#include <stdlib.h>

double *alturas(int cuantas) {
    return (int *)malloc(cuantas * sizeof(int));
}
