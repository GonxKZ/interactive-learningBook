#include <fstream>
#include <print>

#include "tipos.hpp"

struct DronVirtual {
    virtual ~DronVirtual() = default;
    virtual int velocidad() const = 0;
    int vida = 0;
};

int main() {
    for (const bool copia : {false, true}) {
        std::ifstream archivo{"drones.txt"};
        std::deque<Tipo> tipos = lee(archivo, copia);
        std::println("{}", copia ? "copiando al cargar" : "preguntando al padre");
        for (const Tipo& t : tipos)
            std::println("  {:<11} velocidad {}", t.nombre, velocidad(t));
        // region: cambia
        tipos[0].velocidad = 9;  // con el juego en marcha
        std::println("  y ahora, el pesado: {}", velocidad(tipos[1]));
        // endregion
    }
    std::println("un dron ocupa {} bytes, y con una clase por tipo, {}",
                 sizeof(Dron), sizeof(DronVirtual));
    std::istringstream mal{"dron - 40 6 pip\nrapido dorn - 12 -"};
    try {
        (void)lee(mal, true);
    } catch (const std::runtime_error& e) {
        std::println("{}", e.what());
    }
}
