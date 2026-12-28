#include <cstdio>
#include "filtros.hpp"

// region: filtro
int main() {
    Vec p;
    while (std::scanf("%f %f", &p.x, &p.y) == 2) {
        p = gira(p);
        std::printf("%.9g %.9g\n", double(p.x), double(p.y));
    }
}
// endregion
