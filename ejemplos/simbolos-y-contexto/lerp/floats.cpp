#include <cstdio>
#include "utiles.h"

int main() {
    float tiempo = 2.0f;
    std::printf("la puerta está al %g %%\n", lerp(0.0f, 100.0f, tiempo));
}
