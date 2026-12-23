#include <cstdio>
import fisica;

int main() {
    Particula p{.x = 0, .y = 2, .vx = 1, .vy = 0};
    avanza(p, 0.25f);
    std::printf("x=%.4f y=%.4f rapidez=%.4f\n", p.x, p.y, rapidez(p));
}
