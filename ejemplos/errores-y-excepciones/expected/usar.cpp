#include <charconv>
#include <cstdio>
#include <expected>
#include <string>
#include <string_view>

// region: tipos
enum class Fallo { vacio, no_es_un_numero, no_vale };

std::expected<int, Fallo> a_numero(std::string_view letras) {
    if (letras.empty()) return std::unexpected(Fallo::vacio);
    int numero = 0;
    auto [hasta, error] = std::from_chars(letras.data(), letras.data() + letras.size(), numero);
    if (error != std::errc{} || hasta != letras.data() + letras.size())
        return std::unexpected(Fallo::no_es_un_numero);
    return numero;
}

std::expected<int, Fallo> comprobar(int puerto) {
    if (puerto < 1024 || puerto > 65535) return std::unexpected(Fallo::no_vale);
    return puerto;
}

std::expected<int, Fallo> si_esta_vacio(Fallo f) {
    if (f == Fallo::vacio) return 8080;
    return std::unexpected(f);
}
// endregion

const char* explicar(Fallo f) {
    switch (f) {
        case Fallo::vacio: return "está vacío";
        case Fallo::no_es_un_numero: return "no es un número";
        case Fallo::no_vale: return "ese puerto no vale";
    }
    return "?";
}

int main() {
    // region: cadena
    for (std::string_view letras : {"9000", "", "80a80", "22"}) {
        std::expected<std::string, Fallo> direccion =
            a_numero(letras)
                .or_else(si_esta_vacio)
                .and_then(comprobar)
                .transform([](int puerto) { return "localhost:" + std::to_string(puerto); });
        std::printf("«%s»  %s\n", std::string(letras).c_str(),
                    direccion ? direccion->c_str() : explicar(direccion.error()));
    }
    // endregion

    // region: sin-mirar
    std::expected<int, Fallo> malo = a_numero("hola");
    try {
        std::printf("%d\n", malo.value());
    } catch (const std::bad_expected_access<Fallo>& e) {
        std::printf("value() ha lanzado: %s, %s\n", e.what(), explicar(e.error()));
    }
    // endregion
}
