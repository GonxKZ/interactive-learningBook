#include "comun.hpp"

void escribir(const Texto&, const std::vector<Giro>& giros) {
    for (const Giro& g : giros) {
        int n = g.size();
        for (int i = 0; i < n; ++i) {
            std::string_view x = g[i];
            std::cout << x << (i + 1 < n ? ' ' : '\n');
        }
    }
}
