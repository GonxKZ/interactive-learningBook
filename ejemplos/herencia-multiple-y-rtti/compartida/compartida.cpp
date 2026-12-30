#include <cstddef>
#include <cstdio>

// region: clases
struct Numerado {
    static inline int siguiente = 1;
    int id = siguiente++;
};

struct Nodo : virtual Numerado {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador : virtual Numerado {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};
// endregion

struct Celda : Nodo, Observador {
    double guardado = 2;
    double valor() const override { return guardado; }
    void avisar() override {}
};

struct Numero : Nodo {
    double valor() const override { return 1; }
};

// region: usar
void calcular(const Nodo& nodo) { std::printf("calculo el %d\n", nodo.id); }
void cambiar(Observador& quien) { std::printf("aviso al %d\n", quien.id); }
// endregion

// region: lejos
std::ptrdiff_t hasta_el_id(const Nodo& nodo) {
    return reinterpret_cast<const char*>(&nodo.id) - reinterpret_cast<const char*>(&nodo);
}
// endregion

int main() {
    Celda celda;
    Numero numero;
    calcular(celda);
    cambiar(celda);
    std::printf("Celda mide %zu y Numero, %zu\n", sizeof(Celda), sizeof(Numero));
    std::printf("del Nodo al id, %td en la celda y %td en el número\n", hasta_el_id(celda), hasta_el_id(numero));
}

#ifdef HACIA_ABAJO
Celda* celda_de(Numerado* numerado) { return static_cast<Celda*>(numerado); }
#endif
