#include <cstdio>
struct Particula { double x, y, vx, vy; };
void avanza(Particula &p);

int main() {
    Particula p{0, 1, 0, 2};
    avanza(p);
    std::printf("y = %g\n", p.y);
}
