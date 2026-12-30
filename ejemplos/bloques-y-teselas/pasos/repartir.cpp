// En cuántos conjuntos caen las líneas de un recorrido a saltos, y
// cuántas están en un conjunto con más de ocho, que son las que no
// caben. La L2 elige el conjunto con la dirección física, así que se
// prueba también con los marcos de página repartidos al azar.
#include <algorithm>
#include <array>
#include <print>
#include <random>
#include <vector>

constexpr int NUMEROS = 1 << 21, POR_LINEA = 16, LINEAS_POR_PAGINA = 64;

struct Reparto {
    int usados = 0, sobran = 0;
};

// region: reparte
Reparto reparte(const std::vector<int> &lineas, int conjuntos) {
    std::vector<int> tocan(std::size_t(conjuntos), 0);
    for (int linea : lineas) tocan[std::size_t(linea % conjuntos)] += 1;
    Reparto r;
    for (int n : tocan) {
        r.usados += n > 0;
        if (n > 8) r.sobran += n;
    }
    return r;
}
// endregion

int main() {
    std::mt19937 azar(1);
    std::vector<int> marcos(NUMEROS / POR_LINEA / LINEAS_POR_PAGINA);
    for (int &marco : marcos) marco = int(azar() % (1 << 20));
    std::println("       líneas  conjuntos que usa   no caben en la L2");
    std::println("paso           de L1    de L2       tal cual  al azar");
    for (int paso : std::array{255, 256, 257, 264, 272}) {
        std::vector<int> suyas, fisicas;
        for (int i = 0; i < NUMEROS; i += paso) {
            int linea = i / POR_LINEA;
            suyas.push_back(linea);
            int marco = marcos[std::size_t(linea / LINEAS_POR_PAGINA)];
            fisicas.push_back(marco * LINEAS_POR_PAGINA
                              + linea % LINEAS_POR_PAGINA);
        }
        Reparto l1 = reparte(suyas, 64), l2 = reparte(suyas, 2048);
        std::println("{:4}{:9}{:8}{:9}{:15}{:9}", paso, suyas.size(),
                     l1.usados, l2.usados, l2.sobran,
                     reparte(fisicas, 2048).sobran);
    }
}
