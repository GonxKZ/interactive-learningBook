#include <cstdio>

// region: protegido
class Nodo {
public:
    int linea() const { return linea_; }

protected:
    void mover_a(int linea) { linea_ = linea; }

private:
    int linea_ = 1;
};

class Numero : public Nodo {
public:
    void bajar() { mover_a(linea() + 1); }
};
// endregion

int main() {
    Numero dos;
    dos.bajar();
    std::printf("%d\n", dos.linea());
#ifdef DESDE_FUERA
    dos.mover_a(9);
#endif
#ifdef DERIVADA
    dos.linea_ = 9;
#endif
}
