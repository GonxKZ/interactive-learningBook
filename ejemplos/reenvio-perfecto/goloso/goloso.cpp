#include <print>
#include <string>
#include <type_traits>
#include <utility>

struct Persona {
    std::string nombre;

    template <typename T>
#ifdef CON_REQUISITO
        requires(!std::is_same_v<std::remove_cvref_t<T>, Persona>)
#endif
    explicit Persona(T&& n) : nombre(std::forward<T>(n)) {}
};

int main() {
    Persona ana("Ana");
    Persona const fija("Eva");
    Persona copia_de_fija(fija);
    std::println("{}", copia_de_fija.nombre);
#ifdef COPIA
    Persona copia(ana);
    std::println("{}", copia.nombre);
#endif
}
