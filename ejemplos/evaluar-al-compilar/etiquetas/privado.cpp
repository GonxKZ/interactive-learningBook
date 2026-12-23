class Casilla {
    int fila;

public:
    constexpr Casilla(int f) : fila{f} {}
};

template <Casilla c>
int mirar() { return 1; }

int una = mirar<Casilla{3}>();
