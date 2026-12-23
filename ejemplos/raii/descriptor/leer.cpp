#include <cstring>
#include <fstream>
#include <print>
#include "descriptor.hpp"

// region: leer
int leer_cuantas(const char* ruta) {
    Descriptor archivo{ruta};

    char cabecera[8];
    if (read(archivo.numero(), cabecera, 8) != 8) return -1;
    if (std::memcmp(cabecera, "PART", 4) != 0) return -1;

    int cuantas;
    std::memcpy(&cuantas, cabecera + 4, 4);
    return cuantas;
}
// endregion

void crear(const char* ruta, const char* marca, int cuantas) {
    std::ofstream archivo{ruta, std::ios::binary};
    archivo.write(marca, 4);
    archivo.write(reinterpret_cast<const char*>(&cuantas), 4);
}

int main() {
    crear("buena.part", "PART", 1000);
    crear("mala.part", "OTRO", 1000);
    // region: probar
    std::println("buena.part: {}", leer_cuantas("buena.part"));
    for (int i = 0; i < 100; ++i) leer_cuantas("mala.part");
    std::println("buena.part: {}", leer_cuantas("buena.part"));
    try {
        leer_cuantas("no-existe.part");
    } catch (const std::system_error& e) {
        std::println("{}", e.what());
    }
    // endregion
}
