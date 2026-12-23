#include <cstdio>

// region: clases
struct Numerado {
    int id;
    explicit Numerado(int id) : id(id) {}
};

struct Nodo : virtual Numerado {
    Nodo() : Numerado(100) {}
    virtual ~Nodo() = default;
};

struct Observador : virtual Numerado {
    Observador() : Numerado(200) {}
    virtual ~Observador() = default;
};

struct Celda : Nodo, Observador {
    Celda() : Numerado(7) {}
};
// endregion

int main() {
    // region: usar
    Nodo nodo;
    Celda celda;
    std::printf("el nodo suelto, %d; la celda, %d\n", nodo.id, celda.id);
    // endregion
}

#ifdef SIN_DECIRLO
struct Otra : Nodo, Observador {
    Otra() {}
};
#endif
