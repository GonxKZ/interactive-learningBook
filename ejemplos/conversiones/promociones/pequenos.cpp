#include "tipo.hpp"

enum Palo { oros, copas, espadas, bastos };

struct Fecha {
    unsigned dia : 5;
    unsigned segundos : 32;
};

int main() {
    char c = 'A';
    bool si = true;
    short s = 30000;
    float f = 0.5F;
    Fecha hoy{23, 60};
    VER(c + c);
    VER(+c);
    VER(si + si);
    VER(~si);
    VER(s + s);
    VER(copas + copas);
    VER(hoy.dia - 30);
    VER(hoy.segundos - 90);
    VER(f + f);
}
