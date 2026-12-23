#include <print>
#include <string>

struct Ficha {
    std::string nombre;
    Ficha(char const* n) : nombre{n} {}
    Ficha(Ficha const& otra) : nombre{otra.nombre} { std::println("copia"); }
};

void por_valor(Ficha ficha) { ficha.nombre = "nadie"; }
void por_referencia(Ficha& ficha) { ficha.nombre = "nadie"; }
void solo_mirar(Ficha const& ficha) { std::println("miro a {}", ficha.nombre); }

int main() {
    Ficha ficha{"Ada"};
    por_valor(ficha);
    std::println("{}", ficha.nombre);
    por_referencia(ficha);
    std::println("{}", ficha.nombre);
    solo_mirar(ficha);
    solo_mirar("Grace");
}
