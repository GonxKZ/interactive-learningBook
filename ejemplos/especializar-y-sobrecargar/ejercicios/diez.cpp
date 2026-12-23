#include <print>
#include <string>

void f(int) { std::println("int"); }
void f(double) { std::println("double"); }
void f(std::string const&) { std::println("std::string const&"); }
template <typename T>
void f(T*) { std::println("T*"); }

int main() {
    int nota = 7;
    std::string nombre = "Ana";
    f(7);
    f('a');
    f(true);
    f(2.5F);
    f(&nota);
    f("Ana");
    f(nombre);
    f(&nombre);
#ifdef LARGO
    f(7L);
#endif
#ifdef NULO
    f(nullptr);
#endif
}
