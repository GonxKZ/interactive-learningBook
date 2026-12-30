#include <concepts>
#include <print>
#include <string>
#include <utility>

struct Persona {
    std::string nombre;

    template <typename T>
#ifdef CON_REQUISITO
        requires std::constructible_from<std::string, T>
#endif
    explicit Persona(T&& n) : nombre(std::forward<T>(n)) {}
};

#ifdef CON_REQUISITO
struct Alumna : Persona {
    explicit Alumna(char const* n) : Persona(n) {}
    Alumna(Alumna const& otra) : Persona(otra) {}
};
#endif

int main() {
    Persona ana("Ana");
    Persona const fija("Eva");
    Persona copia_de_fija(fija);
    std::println("{}", copia_de_fija.nombre);
#ifdef COPIA
    Persona copia(ana);
    std::println("{}", copia.nombre);
#endif
#ifdef CON_REQUISITO
    Alumna zoe("Zoe");
    std::println("{}", Alumna(zoe).nombre);
#endif
}
