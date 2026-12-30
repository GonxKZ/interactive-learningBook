#include <print>
#include "descriptor.hpp"

void anunciar(Descriptor archivo) {
    std::println("escribo por el {}", archivo.numero());
}

int main() {
    Descriptor notas{"notas.txt", O_WRONLY | O_CREAT};
    anunciar(notas);
}
