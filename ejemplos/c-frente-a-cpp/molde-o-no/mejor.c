#include <stdlib.h>

double *alturas(int cuantas) {
    double *todas = malloc(cuantas * sizeof *todas);
    return todas;
}
