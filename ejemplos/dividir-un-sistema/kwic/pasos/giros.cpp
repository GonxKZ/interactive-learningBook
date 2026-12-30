#include "comun.hpp"

void girar(const Texto& t, std::vector<Giro>& giros) {
    for (int l = 0; l + 1 < std::ssize(t.lineas); ++l)
        for (int p = t.lineas[l]; p < t.lineas[l + 1]; ++p)
            giros.push_back({l, p});
}
