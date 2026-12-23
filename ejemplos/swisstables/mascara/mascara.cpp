#include <bit>
#include <cstdio>

// region: recorrer
// Un bit por casilla. Las que coinciden son la 1, la 6 y la 12.
int main() {
    unsigned mascara = 0b0001'0000'0100'0010;
    while (mascara != 0) {
        int casilla = std::countr_zero(mascara);
        std::printf("hay que mirar la casilla %d\n", casilla);
        mascara &= mascara - 1;
    }
}
// endregion
