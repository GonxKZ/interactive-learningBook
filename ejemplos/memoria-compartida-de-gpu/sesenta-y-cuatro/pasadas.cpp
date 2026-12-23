#include <algorithm>
#include <functional>
#include <iostream>
#include <set>

using Sitio = std::function<int(int, int)>;  // de la fila y la columna, el numero de palabra

int pasadas(const std::function<int(int)> &pide) {
    std::set<int> en_banco[32];
    for (int carril = 0; carril < 32; ++carril) en_banco[pide(carril) % 32].insert(pide(carril));
    std::size_t peor = 0;
    for (const auto &banco : en_banco) peor = std::max(peor, banco.size());
    return int(peor);
}

int main() {
    const auto seguido = [](int f, int c) { return f * 64 + c; };
    // region: sitios
    const auto con_relleno = [](int f, int c) { return f * 65 + c; };
    const auto con_xor = [](int f, int c) { return f * 64 + (c ^ (f % 32)); };
    // endregion
    const std::pair<const char *, Sitio> sitios[] = {{"seguido", seguido}, {"relleno", con_relleno}, {"XOR    ", con_xor}};
    std::cout << "           por filas   por columnas   palabras\n";
    for (const auto &[nombre, sitio] : sitios) {
        int filas = 0, columnas = 0;
        std::set<int> usadas;
        for (int fija = 0; fija < 64; ++fija)
            for (int primero : {0, 32}) {
                filas = std::max(filas, pasadas([&](int l) { return sitio(fija, primero + l); }));
                columnas = std::max(columnas, pasadas([&](int l) { return sitio(primero + l, fija); }));
                for (int l = 0; l < 32; ++l) usadas.insert(sitio(fija, primero + l));
            }
        std::cout << nombre << "    " << filas << "           " << columnas << (columnas < 10 ? " " : "")
                  << "             " << usadas.size() << " en " << *usadas.rbegin() + 1 << "\n";
    }
}
