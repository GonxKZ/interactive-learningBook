// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>
#include <string_view>

// region: anotar
struct SeGuardaComo {
    const char* texto;
};

consteval SeGuardaComo se_guarda_como(std::string_view texto) {
    return {std::define_static_string(texto)};
}

struct Particula {
    [[=se_guarda_como("masa")]] double kilos;
    int vecinas;
};
// endregion

// region: nombre
consteval std::string_view nombre_en_el_archivo(std::meta::info m) {
    for (std::meta::info nota : annotations_of_with_type(m, ^^SeGuardaComo))
        return extract<SeGuardaComo>(nota).texto;
    return identifier_of(m);
}
// endregion

int main() { std::println("{} {}", nombre_en_el_archivo(^^Particula::kilos), nombre_en_el_archivo(^^Particula::vecinas)); }
