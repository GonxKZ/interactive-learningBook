#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
using Clasifica = void(const char*, int, std::uint64_t*);
Clasifica con_switch, con_tabla, con_medios_bytes;
int main() {
    fijar();
    std::mt19937 azar(1);
    // Primero, los 256 bytes posibles en los 64 sitios.
    int casos = 0;
    char bloque[64];
    for (int byte = 0; byte < 256; ++byte)
        for (int sitio = 0; sitio < 64; ++sitio) {
            for (char& c : bloque) c = azar();
            bloque[sitio] = byte;
            std::uint64_t a, b, c;
            con_switch(bloque, 1, &a);
            con_tabla(bloque, 1, &b);
            con_medios_bytes(bloque, 1, &c);
            if (a != b || a != c) std::abort();
            ++casos;
        }
    std::printf("%d bloques al azar, y las tres dicen lo mismo\n\n", casos);
    std::string json = "[";
    while (json.size() < 16384) {
        json += "{\"id\":" + std::to_string(azar() % 100000) + ",\"nombre\":\"";
        for (int letras = 3 + azar() % 9; letras > 0; --letras) json += char('a' + azar() % 26);
        json += "\",\"pos\":[" + std::to_string(azar() % 1000) + "," + std::to_string(azar() % 1000) + "]},";
    }
    std::printf("%.120s\n\n", json.c_str());
    const auto fila = [&](const char* t, Clasifica* f) {
        const double tarda = por_vuelta(16384, [&] {
            static std::uint64_t marcas[256];
            f(json.data(), 256, marcas);
            return marcas[0];
        });
        std::printf("%-20s %6.3f ciclos por byte\n", t, tarda);
    };
    fila("con un switch", con_switch);
    fila("con una tabla", con_tabla);
    fila("con medios bytes", con_medios_bytes);
}
