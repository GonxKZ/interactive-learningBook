#include <print>
#include <string_view>

// region: teclas
enum class Tecla { entrar = 13, intro = 13, izquierda = 37, arriba = 38 };
// endregion

#ifdef CON_SWITCH
// region: switch
constexpr std::string_view nombre(Tecla tecla) {
    switch (tecla) {
        case Tecla::entrar: return "entrar";
        case Tecla::intro: return "intro";
        case Tecla::izquierda: return "izquierda";
        case Tecla::arriba: return "arriba";
    }
    return "?";
}
// endregion
#else
// region: si
constexpr std::string_view nombre(Tecla tecla) {
    if (tecla == Tecla::entrar) return "entrar";
    if (tecla == Tecla::intro) return "intro";
    if (tecla == Tecla::izquierda) return "izquierda";
    if (tecla == Tecla::arriba) return "arriba";
    return "?";
}
// endregion
#endif

int main() { std::println("{}", nombre(Tecla::intro)); }
