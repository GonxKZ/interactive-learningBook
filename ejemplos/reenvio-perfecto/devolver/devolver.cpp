#include <print>
#include <string>
#include <utility>

template <typename T>
decltype(auto) contando(T&& x) {
    std::print("uno más: ");
    return std::forward<T>(x);
}

template <typename T>
T contando_bien(T&& x) {
    std::print("uno más: ");
    return std::forward<T>(x);
}

int main() {
    std::string ana = "Ana";
    contando(ana) = "Eva";
    contando_bien(ana) += " y Zoe";
    std::println("{}", ana);

    auto&& segura = contando_bien(std::string("un texto que no cabe en el sitio de los cortos"));
    std::println("{}", segura);
#ifdef COLGANTE
    auto&& mala = contando(std::string("un texto que no cabe en el sitio de los cortos"));
    std::println("{}", mala);
#endif
}
