#include <cstdint>
#include <cstdlib>
#include <print>
#include <vector>

// Cuántos elementos de un array quedan entre dos líneas de 64 bytes.
std::size_t a_caballo(const void *array, std::size_t bytes,
                      std::size_t cuantos) {
    auto principio = reinterpret_cast<std::uintptr_t>(array);
    std::size_t partidos = 0;
    for (std::size_t i = 0; i < cuantos; i += 1) {
        std::uintptr_t primero = principio + i * bytes;
        std::uintptr_t ultimo = primero + bytes - 1;
        partidos += primero / 64 != ultimo / 64;
    }
    return partidos;
}

std::size_t byte_de_su_linea(const void *sitio) {
    return reinterpret_cast<std::uintptr_t>(sitio) % 64;
}

struct alignas(64) Particula { float campos[16]; };

int main() {
    constexpr std::size_t cuantos = 1 << 20;
    std::println("tamaño    con malloc   con aligned_alloc");
    for (std::size_t bytes : {16, 20, 32, 48, 64}) {
        void *uno = std::malloc(cuantos * bytes);
        void *otro = std::aligned_alloc(64, cuantos * bytes);
        std::println("{:3} bytes {:9.0f} % {:16.0f} %", bytes,
                     100.0 * a_caballo(uno, bytes, cuantos) / cuantos,
                     100.0 * a_caballo(otro, bytes, cuantos) / cuantos);
        if (bytes == 64)
            std::println("\nmalloc empieza en el byte {} de una línea",
                         byte_de_su_linea(uno));
        std::free(uno);
        std::free(otro);
    }
    std::vector<Particula> vector(cuantos);
    std::println("vector con alignas(64), en el {}",
                 byte_de_su_linea(vector.data()));
}
