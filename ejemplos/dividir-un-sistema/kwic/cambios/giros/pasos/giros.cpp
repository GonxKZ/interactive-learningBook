#include "comun.hpp"

void girar(const Texto& t, std::vector<Giro>& giros) {
    for (int l = 0; l + 1 < std::ssize(t.lineas); ++l)
        for (int p = t.lineas[l]; p < t.lineas[l + 1]; ++p) {
            int de = t.lineas[l], n = t.lineas[l + 1] - de;
            Giro& giro = giros.emplace_back();
            for (int i = 0; i < n; ++i) {
                int q = de + (p - de + i) % n;
                giro.emplace_back(t.letras.data() + t.palabras[q],
                                  t.letras.data() + t.palabras[q + 1]);
            }
        }
}
