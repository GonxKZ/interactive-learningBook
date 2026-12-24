#include "mundo.hpp"

void Mundo::paso() {
    std::vector<Vec> f(p.size());
    for (std::size_t i = 0; i < p.size(); ++i)
        for (std::size_t j = 0; j < p.size(); ++j)
            if (i != j) {
                Vec empuje = fuerza(p[i], p[j]);
                f[i].x += empuje.x, f[i].y += empuje.y;
            }
    for (std::size_t i = 0; i < p.size(); ++i) p[i].x += f[i].x / 60, p[i].y += f[i].y / 60;
}
