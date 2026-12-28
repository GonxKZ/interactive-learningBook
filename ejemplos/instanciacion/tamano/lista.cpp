#include <vector>

#ifdef DELGADA
class ListaDeDirecciones {
public:
    void poner(std::size_t donde, void* que);
    void quitar(std::size_t donde);
    void* ver(std::size_t donde) const { return datos_[donde]; }

private:
    std::vector<void*> datos_;
};

void ListaDeDirecciones::poner(std::size_t donde, void* que) {
    datos_.insert(datos_.begin() + static_cast<std::ptrdiff_t>(donde), que);
}
void ListaDeDirecciones::quitar(std::size_t donde) {
    datos_.erase(datos_.begin() + static_cast<std::ptrdiff_t>(donde));
}

template <typename T>
class Lista {
public:
    void poner(std::size_t donde, T* que) { todas_.poner(donde, que); }
    void quitar(std::size_t donde) { todas_.quitar(donde); }
    T* ver(std::size_t donde) const { return static_cast<T*>(todas_.ver(donde)); }

private:
    ListaDeDirecciones todas_;
};
#else
template <typename T>
class Lista {
public:
    void poner(std::size_t donde, T* que) {
        datos_.insert(datos_.begin() + static_cast<std::ptrdiff_t>(donde), que);
    }
    void quitar(std::size_t donde) {
        datos_.erase(datos_.begin() + static_cast<std::ptrdiff_t>(donde));
    }
    T* ver(std::size_t donde) const { return datos_[donde]; }

private:
    std::vector<T*> datos_;
};
#endif

template <int N>
struct Cosa {};

template <int N>
int probar(Lista<Cosa<N>>& lista, Cosa<N>* cosa) {
    lista.poner(0, cosa);
    lista.quitar(1);
    return lista.ver(0) == cosa;
}

template int probar(Lista<Cosa<1>>&, Cosa<1>*);
template int probar(Lista<Cosa<2>>&, Cosa<2>*);
template int probar(Lista<Cosa<3>>&, Cosa<3>*);
template int probar(Lista<Cosa<4>>&, Cosa<4>*);
template int probar(Lista<Cosa<5>>&, Cosa<5>*);
template int probar(Lista<Cosa<6>>&, Cosa<6>*);
template int probar(Lista<Cosa<7>>&, Cosa<7>*);
template int probar(Lista<Cosa<8>>&, Cosa<8>*);
