#include <cstdio>
#include <new>

// region: dentro
struct Dentro {
    double debe = 0;
    int vivas = 7;
};
// endregion

// region: bufer
class Emisor {
public:
    Emisor() { new (&sitio) Dentro; }
    ~Emisor() { dentro()->~Dentro(); }
    int vivas() { return dentro()->vivas; }

private:
    Dentro* dentro() {
        return std::launder(reinterpret_cast<Dentro*>(&sitio));
    }
    bool activo = true;
    char sitio[16];  // sizeof(Dentro), mirado a mano
};
// endregion

int main() {
    static Emisor e;
    std::printf("%d\n", e.vivas());
}
