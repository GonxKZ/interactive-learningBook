#include <algorithm>
#include <cstdint>
#include <print>
#include <string>
#include <utility>
#include <vector>

// region: datos
struct Handle { std::uint32_t casilla : 24, generacion : 8; };

// Los valores van seguidos. Las casillas dicen dónde está cada uno.
class Almacen {
    struct Casilla { std::uint32_t lugar; std::uint8_t generacion; };
    std::vector<std::string> valores;
    std::vector<std::uint32_t> casilla_de; // de quién es cada valor
    std::vector<Casilla> casillas;
    std::vector<std::uint32_t> libres;
// endregion

public:
    // region: mete
    Handle mete(std::string valor) {
        if (libres.empty()) {
            libres.push_back(static_cast<std::uint32_t>(casillas.size()));
            casillas.push_back({0, 0});
        }
        std::uint32_t casilla = libres.back();
        libres.pop_back();
        auto lugar = static_cast<std::uint32_t>(valores.size());
        casillas[casilla].lugar = lugar;
        valores.push_back(std::move(valor));
        casilla_de.push_back(casilla);
        return {casilla, casillas[casilla].generacion};
    }
    // endregion
    // region: busca
    std::string *busca(Handle h) {
        const Casilla &c = casillas[h.casilla];
        return c.generacion == h.generacion ? &valores[c.lugar] : nullptr;
    }
    // endregion
    // region: saca
    void saca(Handle h) {
        if (busca(h) == nullptr) return;
        std::uint32_t lugar = casillas[h.casilla].lugar;
        valores[lugar] = std::move(valores.back()); // tapa el hueco
        casilla_de[lugar] = casilla_de.back();
        casillas[casilla_de[lugar]].lugar = lugar;
        valores.pop_back();
        casilla_de.pop_back();
        casillas[h.casilla].generacion += 1; // los handles viejos caducan
        libres.push_back(h.casilla);
    }
    // endregion
    std::vector<std::string> &todos() { return valores; }
};

// region: mirar
// A quién encuentra cada una. `puntero` es una dirección guardada.
void mira(const char *que, Almacen &almacen, std::uintptr_t puntero,
          std::size_t indice, Handle handle) {
    std::string *esta = almacen.busca(handle);
    auto &valores = almacen.todos();
    auto primero = reinterpret_cast<std::uintptr_t>(valores.data());
    std::size_t lugar = (puntero - primero) / sizeof(std::string);
    std::println("{:26} {:10} {:10} {}", que,
                 lugar < valores.size() ? valores[lugar] : "fuera",
                 indice < valores.size() ? valores[indice] : "fuera",
                 esta ? *esta : "caducado");
}
// endregion

int main() {
    std::println("{:26} {:10} {:10} {}", "", "puntero", "índice",
                 "handle");
    // region: principal
    Almacen almacen;
    almacen.todos().reserve(4);
    Handle ana = almacen.mete("ana");
    almacen.mete("bruno");
    Handle carla = almacen.mete("carla");
    auto puntero = reinterpret_cast<std::uintptr_t>(almacen.busca(carla));
    std::size_t indice = 2;
    mira("al apuntar a carla", almacen, puntero, indice, carla);
    almacen.saca(ana);
    mira("se va ana", almacen, puntero, indice, carla);
    almacen.mete("diego");
    mira("llega diego", almacen, puntero, indice, carla);
    for (int i = 0; i < 100; i += 1) almacen.mete("otro");
    mira("llegan cien más", almacen, puntero, indice, carla);
    almacen.saca(carla);
    almacen.mete("elena");
    mira("se va carla, llega elena", almacen, puntero, indice, carla);
    // endregion
}
