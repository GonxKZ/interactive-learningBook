template <typename T>
struct Caja {
    static_assert(sizeof(T) <= 64, "no cabe en la caja");
    T dentro;
};

struct Enorme {
    char datos[1000];
};

Caja<Enorme>* a_una_caja = nullptr;
Caja<Enorme> dame_una_caja();

#ifdef OBJETO
Caja<Enorme> caja;
#endif
