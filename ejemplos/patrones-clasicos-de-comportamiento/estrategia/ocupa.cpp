#include "contar.hpp"

#include <array>
#include <memory>
#include <print>
#include "formas.hpp"

template <class F>
void anota(const char* forma, std::size_t guarda, F crear) {
    peticiones = 0, bytes_pedidos = 0;
    crear();
    std::println("{:<36}{:>6}{:>12}{:>8}", forma, guarda, peticiones,
                 bytes_pedidos);
}

int main() {
    std::println("{:<36}{:>6}{:>12}{:>8}", "", "guarda", "peticiones", "bytes");
    // region: crear
    anota("objeto virtual, sin datos", sizeof(std::unique_ptr<Mezcla>),
          [] { std::unique_ptr<Mezcla> m = std::make_unique<Multiplicar>(); });
    anota("objeto virtual, con la opacidad", sizeof(std::unique_ptr<Mezcla>),
          [] { std::unique_ptr<Mezcla> m = std::make_unique<Opacidad>(128); });
    // endregion
    anota("puntero a función", sizeof(Funcion), [] {});

    using Cualquiera = std::function<Canal(Canal, Canal)>;
    const auto opacidad = [c = 128](Canal f, Canal t) -> Canal {
        return (f * (255 - c) + t * c) / 255;
    };
    // region: curva
    std::array<Canal, 256> curva;
    for (int i = 0; i < 256; ++i) curva[i] = i * i / 255;
    const auto con_curva = [curva](Canal, Canal t) { return curva[t]; };
    // endregion
    anota("std::function, con la opacidad", sizeof(Cualquiera),
          [&] { Cualquiera m = opacidad; });
    anota("std::function, con una curva", sizeof(Cualquiera),
          [&] { Cualquiera m = con_curva; });
    // region: contada
    const auto compartida = std::make_shared<std::array<Canal, 256>>(curva);
    const auto con_compartida = [compartida](Canal, Canal t) {
        return (*compartida)[t];
    };
    // endregion
    anota("std::function, con un shared_ptr", sizeof(Cualquiera),
          [&] { Cualquiera m = con_compartida; });
    anota("lambda, con la opacidad", sizeof(opacidad), [&] {
        [[maybe_unused]] auto m = opacidad;
    });
    anota("lambda, con una curva", sizeof(con_curva), [&] {
        [[maybe_unused]] auto m = con_curva;
    });
    anota("enum", sizeof(Modo), [] {});
}
