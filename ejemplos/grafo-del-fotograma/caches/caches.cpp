// Dos pases y dos cachés. El primero pinta a través de la de color y el
// segundo lee a través de la de texturas, y ninguna mira lo que tiene la
// otra. El segundo espera a que acabe el primero, y aun así puede leer mal.
#include <algorithm>
#include <array>
#include <cstdint>
#include <list>
#include <print>
#include <string_view>
#include <unordered_map>
#include <vector>

constexpr int LINEA = 16;  // píxeles: a 4 bytes cada uno, 64 bytes
using Linea = std::array<std::uint32_t, LINEA>;
using Memoria = std::vector<Linea>;

struct Copia {
    int cual;  // qué línea de la memoria es
    Linea datos;
    bool pintada = false;  // y la memoria todavía no lo sabe
};

// Guarda las últimas líneas que se han usado y tira la más antigua.
class Cache {
public:
    Cache(Memoria& de, std::size_t lineas) : memoria{de}, caben{lineas} {}

    void pinta(int pixel, std::uint32_t valor) {
        Copia& c = trae(pixel / LINEA);
        c.datos[std::size_t(pixel % LINEA)] = valor;
        c.pintada = true;
    }
    std::uint32_t lee(int pixel) {
        return trae(pixel / LINEA).datos[std::size_t(pixel % LINEA)];
    }

    // region: mitades
    // Lo que se ha pintado y seguía solo aquí pasa a la memoria.
    void saca() {
        for (Copia& c : copias) devuelve(c);
    }
    // Se tiran las copias. La próxima vez habrá que ir a la memoria.
    void olvida() {
        copias.clear();
        donde.clear();
    }
    // endregion

private:
    Memoria& memoria;
    std::size_t caben;
    std::list<Copia> copias;  // la que se ha usado hace menos, delante
    std::unordered_map<int, std::list<Copia>::iterator> donde;

    void devuelve(Copia& c) {
        if (c.pintada) memoria[std::size_t(c.cual)] = c.datos;
        c.pintada = false;
    }
    Copia& trae(int cual) {
        if (const auto ya = donde.find(cual); ya != donde.end()) {
            copias.splice(copias.begin(), copias, ya->second);
        } else {
            if (copias.size() == caben) {
                devuelve(copias.back());
                donde.erase(copias.back().cual);
                copias.pop_back();
            }
            copias.push_front({cual, memoria[std::size_t(cual)]});
            donde[cual] = copias.begin();
        }
        return copias.front();
    }
};

constexpr std::uint32_t VIEJO = 1, NUEVO = 2;

// Cuántos píxeles viejos encuentra el segundo pase.
int viejos(int pixeles, bool saca, bool olvida) {
    // region: prueba
    Memoria memoria(std::size_t(pixeles / LINEA));
    for (Linea& l : memoria) l.fill(VIEJO);
    Cache color{memoria, 64}, texturas{memoria, 256};

    // En el fotograma anterior alguien leyó esta textura.
    for (int i = 0; i < pixeles; ++i) texturas.lee(i);
    // En este se pinta entera, y el que la lee espera a que acabe.
    for (int i = 0; i < pixeles; ++i) color.pinta(i, NUEVO);
    if (saca) color.saca();
    if (olvida) texturas.olvida();

    int mal = 0;
    for (int i = 0; i < pixeles; ++i) mal += texturas.lee(i) != NUEVO;
    // endregion
    return mal;
}

int main() {
    std::println("{:<30}{:>9}{:>14}", "", "64 × 64", "1920 × 1080");
    const auto prueba = [](std::string_view que, bool saca, bool olvida) {
        std::println("{:<30}{:>9}{:>14}", que, viejos(64 * 64, saca, olvida),
                     viejos(1920 * 1080, saca, olvida));
    };
    prueba("esperar", false, false);
    prueba("esperar y sacar", true, false);
    prueba("esperar y olvidar", false, true);
    prueba("esperar, sacar y olvidar", true, true);
}
