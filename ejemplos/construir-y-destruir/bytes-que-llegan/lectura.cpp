#include <cstddef>
#include <cstring>
#include <memory>
#include <print>

struct Cabecera {
    unsigned tipo;
    unsigned longitud;
};

Cabecera copiar(const std::byte* bytes) {
    Cabecera c;
    std::memcpy(&c, bytes, sizeof c);
    return c;
}

int main() {
    const std::byte recibidos[8]{std::byte{1}, {}, {}, {}, std::byte{64}, {}, {}, {}};
    Cabecera c = copiar(recibidos);
    std::println("tipo {}, longitud {}", c.tipo, c.longitud);
#ifdef __cpp_lib_start_lifetime_as
    std::println("start_lifetime_as: {}", __cpp_lib_start_lifetime_as);
#else
    std::println("start_lifetime_as: esta biblioteca no lo tiene");
#endif
}
