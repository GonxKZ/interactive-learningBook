#include <print>
#include <string>

struct Animal {};
struct Mamifero : Animal {};
struct Perro : Mamifero {};

void ver(std::string&) { std::println("std::string&"); }
void ver(std::string const&) { std::println("std::string const&"); }
void ver(std::string&&) { std::println("std::string&&"); }

void llamar(Animal const&) { std::println("Animal"); }
void llamar(Mamifero const&) { std::println("Mamifero"); }

void mirar(void const*) { std::println("void const*"); }
void mirar(bool) { std::println("bool"); }

void copiar(int) {}
void copiar(int const&) {}

int main() {
    std::string nombre = "Ana";
    std::string const fijo = "Eva";
    ver(nombre);
    ver(fijo);
    ver(std::string("Zoe"));
    llamar(Perro{});
    mirar(&nombre);
#ifdef COPIAR
    copiar(7);
#endif
}
