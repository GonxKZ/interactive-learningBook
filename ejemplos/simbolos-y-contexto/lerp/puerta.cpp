#include <cstdio>
#include "utiles.h"

int main() {
    double tiempo = 2.0;
    std::printf("la puerta está al %g %%\n", lerp(0.0, 100.0, tiempo));
}
