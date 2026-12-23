#include <print>

namespace lib {
struct Dato {
    int valor;
};
#ifdef VERSION_2
void registrar(Dato, long) { std::println("lib::registrar"); }
#endif
}

namespace app {
void registrar(lib::Dato, double) { std::println("app::registrar"); }

void usar() { registrar(lib::Dato{7}, 1L); }
}

int main() { app::usar(); }
