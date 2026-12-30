#include <cstdio>

struct Particula {
    double x = 1, y = 2;
    int vecinas = 7;
    double masa = 0.5;
};

int main() {
    Particula p;
    std::printf("%g %g %d %g\n", p.x, p.y, p.vecinas, p.masa);
}
