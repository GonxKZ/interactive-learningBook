#include <print>

void avisar(int) { std::println("::avisar(int)"); }

namespace geo {
struct Punto {
    int x, y;
    friend void avisar(Punto, int) { std::println("la amiga de Punto"); }
};
void avisar(Punto) { std::println("geo::avisar(Punto)"); }
}

namespace app {
void avisar(double) { std::println("app::avisar(double)"); }

struct Alarma {
    void probar(geo::Punto p) { avisar(p); }
};
}

int main() { app::Alarma{}.probar({3, 4}); }
