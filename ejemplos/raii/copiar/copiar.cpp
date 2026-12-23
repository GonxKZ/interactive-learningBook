#include <print>
#include <vector>
#include "descriptor.hpp"

// region: copiar
void copiar(const char* de, const char* a) {
    Descriptor origen{de};
    Descriptor destino{a, O_WRONLY | O_CREAT | O_TRUNC};
    std::vector<char> bufer(65536);

    while (true) {
        const ssize_t leidos = read(origen.numero(), bufer.data(), bufer.size());
        if (leidos == 0) return;
        if (leidos == -1) throw std::system_error{errno, std::generic_category(), de};
        if (write(destino.numero(), bufer.data(), leidos) != leidos)
            throw std::system_error{errno, std::generic_category(), a};
    }
}
// endregion

void probar(const char* de, const char* a) {
    try {
        copiar(de, a);
        std::println("copiado en {}", a);
    } catch (const std::system_error& e) {
        std::println("{}", e.what());
    }
}

int main() {
    probar("copiar.cpp", "copia.txt");
    probar("no-existe.txt", "copia.txt");
    probar("copiar.cpp", "/dev/full");
}
