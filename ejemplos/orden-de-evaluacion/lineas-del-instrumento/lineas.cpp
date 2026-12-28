// Las líneas del instrumento, tal como están en él. Cada una dice lo que da, y la edición la pone quien compila.
#include <cstdio>
#include <map>
#include <memory>

void dice(char letra) { std::printf(" %c", letra); }

int puntos = 1;
int premio() { puntos = 10; return 100; }

void ver(int x, int y) { std::printf(" %d %d", x, y); }

int vivos = 0;
struct A {
    A() { ++vivos; }
    ~A() { --vivos; }
};
int g() { throw 1; }
void f(std::unique_ptr<A>, int) {}

namespace numeros {
int casilla = 0;
int a() { dice('a'); return 2; }
int& a_ref() { dice('a'); return casilla; }
int b() { dice('b'); return 3; }
int c() { dice('c'); return 4; }
void f(int, int) {}
}

namespace clase {
struct N { int valor; };
N operator+(N x, N y) { return {x.valor + y.valor}; }
N operator<<(N x, N y) { return {x.valor << y.valor}; }
bool operator&&(N x, N y) { return x.valor != 0 && y.valor != 0; }
N operator,(N, N y) { return y; }
N a() { dice('a'); return {2}; }
N b() { dice('b'); return {3}; }
void f(N, N) {}
}

template <class Linea>
void prueba(char const* nombre, Linea linea) {
    std::printf("%s:", nombre);
    linea();
    std::puts("");
}

int main() {
    prueba("dos-incrementos", [] { int i = 1; ver(++i, ++i); });
    prueba("dos-recursos", [] {
        try { f(std::unique_ptr<A>(new A), g()); } catch (int) {}
        std::printf(vivos == 0 ? " no se pierde nada" : " se pierde el A");
    });
    prueba("puntos", [] { int total = puntos + premio(); std::printf(" %d", total); });
    prueba("casilla", [] {
        std::map<int, int> m;
        m[0] = m.size();
        std::printf(" {0: %d}", m[0]);
    });
    prueba("tres-llamadas", [] {
        using namespace numeros;
        int total = a() + b() * c();
        std::printf(" = %d", total);
    });

    prueba("suma-numeros", [] { using namespace numeros; (void)(a() + b()); });
    prueba("suma-clase", [] { using namespace clase; (void)(a() + b()); });
    prueba("desplaza-numeros", [] { using namespace numeros; (void)(a() << b()); });
    prueba("desplaza-clase", [] { using namespace clase; (void)(a() << b()); });
    prueba("asigna-numeros", [] { using namespace numeros; a_ref() = b(); });
    prueba("asigna-clase", [] { using namespace clase; a() = b(); });
    prueba("argumentos-numeros", [] { using namespace numeros; numeros::f(a(), b()); });
    prueba("argumentos-clase", [] { using namespace clase; clase::f(a(), b()); });
    prueba("y-numeros", [] { using namespace numeros; (void)(a() && b()); });
    prueba("y-clase", [] { using namespace clase; (void)(a() && b()); });
    prueba("coma-numeros", [] { using namespace numeros; (void)(a(), b()); });
    prueba("coma-clase", [] { using namespace clase; (void)(a(), b()); });
}
