#include <typeinfo>

struct Nodo {
    virtual ~Nodo() = default;
};
struct Celda : Nodo {};

// region: preguntas
bool es_una_celda(const Nodo& nodo) { return typeid(nodo) == typeid(Celda); }
const Celda* como_celda(const Nodo& nodo) { return dynamic_cast<const Celda*>(&nodo); }
const void* principio(const Nodo& nodo) { return dynamic_cast<const void*>(&nodo); }
// endregion
