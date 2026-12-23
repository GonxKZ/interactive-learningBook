#include <print>

void avisar(int) { std::println("::avisar(int)"); }

namespace app {
void avisar(double) { std::println("app::avisar(double)"); }

void llamar() { avisar(7); }

struct Alarma {
    void avisar(char const*) { std::println("Alarma::avisar"); }
#ifdef CLASE
    void probar() { avisar(7); }
#endif
    void fuera() { ::avisar(7); }
};
}

int main() {
    app::llamar();
    app::Alarma{}.fuera();
}
