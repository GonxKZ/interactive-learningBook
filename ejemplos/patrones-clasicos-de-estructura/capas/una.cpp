// Guarda un millón de bytes, o ninguno, con las capas y la forma pedidas.
#include <print>
#include <string_view>
#include <vector>

#include "guardar.hpp"
#include "plantillas.hpp"

template <class Una, class Base>
std::unique_ptr<Base> encima(std::unique_ptr<Base> s) {
    return std::make_unique<Una>(std::move(s));
}

int main(int, char** argv) {
    const std::string_view forma = argv[1];
    const int capas = argv[2][0] - '0';
    const std::size_t n = std::string_view{argv[3]} == "nada" ? 0 : 1'000'000;
    std::vector<std::uint8_t> todo(1'000'000), disco(1'000'000);
    for (std::size_t i = 0; i < todo.size(); ++i)
        todo[i] = static_cast<std::uint8_t>(i * 7 + i / 251);
    const Bloque partida{todo.data(), n};
    if (forma == "virtual") {
        std::unique_ptr<Salida> s = std::make_unique<EnMemoria>(disco.data());
        if (capas > 0) s = encima<ConClave>(std::move(s));
        if (capas > 1) s = encima<ConSuma>(std::move(s));
        if (capas > 2) s = encima<ConCuenta>(std::move(s));
        guarda(partida, *s);
    } else if (forma == "bloques") {
        std::unique_ptr<SalidaDeBloques> s =
            std::make_unique<MemoriaDeBloques>(disco.data());
        if (capas > 0) s = encima<ClaveDeBloques>(std::move(s));
        if (capas > 1) s = encima<SumaDeBloques>(std::move(s));
        if (capas > 2) s = encima<CuentaDeBloques>(std::move(s));
        guarda(partida, *s);
    } else {
        EnMemoriaDirecta m{disco.data()};
        Clave<EnMemoriaDirecta> una{m};
        Suma<Clave<EnMemoriaDirecta>> dos{una};
        Cuenta<Suma<Clave<EnMemoriaDirecta>>> tres{dos};
        if (capas == 0) guarda_directa(partida, m);
        if (capas == 1) guarda_directa(partida, una);
        if (capas == 2) guarda_directa(partida, dos);
        if (capas == 3) guarda_directa(partida, tres);
        // Se enseñan, para que el compilador no quite las cuentas.
        std::println(stderr, "{} {} {}", dos.suma, tres.siguiente.suma,
                     tres.cuenta);
    }
    unsigned long suma = 0;
    for (const std::uint8_t b : disco) suma = suma * 31 + b;
    std::println("{}", suma);
}
