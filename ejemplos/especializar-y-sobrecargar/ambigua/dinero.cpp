#ifdef ARREGLO
#define A_MANO explicit
#else
#define A_MANO
#endif

struct Dinero {
    Dinero(int centimos) : centimos(centimos) {}
    A_MANO operator int() const { return centimos; }

    int centimos;
};

bool operator==(Dinero a, Dinero b) { return a.centimos == b.centimos; }

int main() {
    Dinero saldo = 700;
    return saldo == 0;
}
