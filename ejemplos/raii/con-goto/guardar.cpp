#include <cstring>
#include <mutex>
#include <print>
#include <vector>
#include "descriptor.hpp"

struct Particula { double x, v; };
std::mutex cerrojo;

// region: guardar
void guardar(const char* ruta, const std::vector<Particula>& p) {
    std::lock_guard<std::mutex> guardian{cerrojo};

    const int cuantas = p.size();
    std::vector<char> bufer(8 + cuantas * sizeof(Particula));
    std::memcpy(bufer.data(), "PART", 4);
    std::memcpy(bufer.data() + 4, &cuantas, 4);
    std::memcpy(bufer.data() + 8, p.data(), cuantas * sizeof(Particula));

    Descriptor archivo{ruta, O_WRONLY | O_CREAT | O_TRUNC};
    if (write(archivo.numero(), bufer.data(), bufer.size()) != std::ssize(bufer))
        throw std::system_error{errno, std::generic_category(), ruta};
    if (fsync(archivo.numero()) == -1)
        throw std::system_error{errno, std::generic_category(), ruta};
}
// endregion

void probar(const char* ruta) {
    try {
        guardar(ruta, {{0.0, 1.0}, {1.0, 0.5}});
        std::println("guardada en {}", ruta);
    } catch (const std::system_error& e) {
        std::println("{}", e.what());
    }
}

int main() {
    probar("nube.part");
    probar("no/existe.part");
    probar("/dev/full");
}
