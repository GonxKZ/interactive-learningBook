#include "nombre.hpp"
#include <print>
#include <vector>

template <typename T> void a(T) { std::println("a  {}", nombre<T>()); }
template <typename T> void b(T const&) { std::println("b  {}", nombre<T>()); }
template <typename T> void c(T*) { std::println("c  {}", nombre<T>()); }
template <typename T> void d(T const*) { std::println("d  {}", nombre<T>()); }
template <typename T> void e(std::vector<T*> const&) { std::println("e  {}", nombre<T>()); }
template <typename T> void f(T (*)(int)) { std::println("f  {}", nombre<T>()); }

char const* mensaje(int) { return "hola"; }

int main() {
    int const fija = 7;
    a("hola");
    b("hola");
    c(&fija);
    d(&fija);
    e(std::vector<char const*>{});
    f(mensaje);
}
