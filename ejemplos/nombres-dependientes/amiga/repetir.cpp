#include <print>

namespace geo {
struct Punto {
    int x, y;
    friend void repetir(Punto p, int veces) {
        while (veces-- > 0) std::println("({}, {})", p.x, p.y);
    }
};
#ifdef FUERA
void repetir(Punto, int);
#endif
}

int main() {
    geo::Punto p{3, 4};
    repetir(p, 2);
#ifdef APELLIDO
    geo::repetir(p, 1);
#endif
#ifdef LLAVES
    repetir({3, 4}, 1);
#endif
}
