#include <math.h>
#include <cstdio>
#include "utiles.h"

using namespace std;

int main() {
    double tiempo = 2.0;
    std::printf("la puerta está al %g %%\n", juego::lerp(0.0, 100.0, tiempo));
}
