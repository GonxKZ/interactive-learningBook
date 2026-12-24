#include <cstdio>

#include "palabra.hpp"

void escribe(const char* nombre, std::uint64_t x) {
    unsigned char bytes[8];
    std::memcpy(bytes, &x, 8);                  // en el orden en que están en memoria
    std::printf("%s", nombre);
    for (const unsigned char byte : bytes) std::printf(" %02x", byte);
}

int main() {
    for (const char* letras : {"catorce.", "cat\0rce.", "ca\0\0\1ce."}) {
        std::uint64_t x;
        std::memcpy(&x, letras, 8);
        escribe("bytes ", x);
        escribe("\nmarcas", ceros(x));
        if (ceros(x) != 0) std::printf("  el primero es el %d", std::countr_zero(ceros(x)) / 8);
        std::puts("\n");
    }
}
