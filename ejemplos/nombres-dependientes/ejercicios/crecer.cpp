#include <print>

namespace lib {
namespace tipos {
struct Dato {
    int valor;
};
bool operator==(Dato a, Dato b) { return a.valor == b.valor; }
}
using tipos::Dato;

void registrar(Dato, long) { std::println("lib::registrar"); }
}

namespace app {
void registrar(lib::Dato, double) { std::println("app::registrar"); }

void usar() {
    lib::Dato dato{7};
    registrar(dato, 1L);
    lib::registrar(dato, 1L);
    std::println("{}", dato == lib::Dato{7});
}
}

int main() { app::usar(); }
