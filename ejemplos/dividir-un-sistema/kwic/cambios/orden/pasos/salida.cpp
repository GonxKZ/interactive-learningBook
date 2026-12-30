#include "comun.hpp"

void escribir(const Texto& t, std::vector<Giro>& giros) {
    while (!giros.empty()) {
        Giro g = sacar(t, giros);
        int de = t.lineas[g.linea], n = t.lineas[g.linea + 1] - de;
        for (int i = 0; i < n; ++i) {
            int p = de + (g.palabra - de + i) % n;
            std::string_view x{t.letras.data() + t.palabras[p],
                               t.letras.data() + t.palabras[p + 1]};
            std::cout << x << (i + 1 < n ? ' ' : '\n');
        }
    }
}
