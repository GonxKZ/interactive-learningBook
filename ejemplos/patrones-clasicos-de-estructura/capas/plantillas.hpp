// Las mismas capas, cuando se sabe al compilar cuáles van a ser.
#pragma once
#include <cstdint>

struct EnMemoriaDirecta {
    explicit EnMemoriaDirecta(std::uint8_t* d) : donde{d} {}
    void pon(std::uint8_t byte) { *donde++ = byte; }
    std::uint8_t* donde;
};

// region: capas
template <class Siguiente>
struct Clave {
    void pon(std::uint8_t byte) { siguiente.pon(byte ^ 0x5a); }
    Siguiente siguiente;
};

template <class Siguiente>
struct Suma {
    void pon(std::uint8_t byte) {
        suma = suma * 31 + byte;
        siguiente.pon(byte);
    }
    Siguiente siguiente;
    std::uint32_t suma = 0;
};

template <class Siguiente>
struct Cuenta {
    void pon(std::uint8_t byte) {
        ++cuenta;
        siguiente.pon(byte);
    }
    Siguiente siguiente;
    std::uint32_t cuenta = 0;
};
// endregion
