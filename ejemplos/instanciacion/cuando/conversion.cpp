template <typename T>
struct Limite {
    static_assert(sizeof(T) <= 64, "no cabe en la caja");
};

template <typename T>
struct Caja : Limite<T> {};

struct Enorme {
    char datos[1000];
};

void mirar(void*);
void mirar(Limite<Enorme>*);

void probar(Caja<Enorme>* caja) { mirar(caja); }
