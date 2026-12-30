#include <print>
#include <string>

void subir(int& nota) { ++nota; }
void saludar(std::string const& nombre) { std::println("Hola, {}", nombre); }

template <typename F, typename T>
void con_referencia(F f, T& x) { f(x); }

template <typename F, typename T>
void con_const(F f, T const& x) { f(x); }

int main() {
    int nota = 7;
    con_referencia(subir, nota);
    con_const(saludar, std::string("Ana"));
    std::println("{}", nota);
#ifdef TEMPORAL
    con_referencia(saludar, std::string("Ana"));
#endif
#ifdef CAMBIAR
    con_const(subir, nota);
#endif
}
