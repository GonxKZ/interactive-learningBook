#include <cstdio>
#include "fuerza.h"

int main() {
    const Fuerza &f = muelle();
    std::printf("en x tira %g\n", f.en_x(1));
    std::printf("en y tira %g\n", f.en_y(1));
}
