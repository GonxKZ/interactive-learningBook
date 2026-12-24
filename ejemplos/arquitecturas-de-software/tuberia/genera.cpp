#include <cstdio>
#include "filtros.hpp"

int main() {
    for (int i = 0; i < 100'000; ++i) {
        Vec p = genera(i);
        std::printf("%.9g %.9g\n", double(p.x), double(p.y));
    }
}
