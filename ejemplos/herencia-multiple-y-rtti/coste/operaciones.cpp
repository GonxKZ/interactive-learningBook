#include <typeinfo>

#include "clases.hpp"

// region: operaciones
int nada(const Par&) { return 0; }
int por_la_primera(const Par& p) { return p.nodo->valor(); }
int por_la_segunda(const Par& p) { return p.observador->avisar(); }
int comparar_typeid(const Par& p) { return typeid(*p.nodo) == typeid(Celda); }
int a_su_clase(const Par& p) { return dynamic_cast<Celda*>(p.nodo) != nullptr; }
int a_una_del_medio(const Par& p) { return dynamic_cast<Escuchado*>(p.nodo) != nullptr; }
int de_lado(const Par& p) { return dynamic_cast<Observador*>(p.nodo) != nullptr; }
// endregion
