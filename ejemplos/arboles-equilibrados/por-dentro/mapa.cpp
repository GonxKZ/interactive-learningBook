#include <cstddef>
#include <cstdio>
#include <iterator>
#include <map>
#include <memory>
#include <span>

// region: mapa
using Mapa = std::map<long, long>;
using Nodo = std::_Rb_tree_node<Mapa::value_type>;
using Base = std::_Rb_tree_node_base;

// Los iteradores de libstdc++ llevan dentro el puntero al nodo.
const Base* nodo_de(Mapa::const_iterator i) { return i._M_node; }
// endregion

long clave(const Base* b) { return static_cast<const Nodo*>(b)->_M_valptr()->first; }

int main() {
    std::printf("un nodo de map<long, long> ocupa %zu bytes\n", sizeof(Nodo));
    std::printf("  color     en el %2zu, de %zu bytes\n", offsetof(Base, _M_color), sizeof(Base::_M_color));
    std::printf("  padre     en el %2zu\n", offsetof(Base, _M_parent));
    std::printf("  izquierdo en el %2zu\n", offsetof(Base, _M_left));
    std::printf("  derecho   en el %2zu\n", offsetof(Base, _M_right));
    std::printf("  la pareja en el %2zu, de %zu bytes\n", sizeof(Base), sizeof(Mapa::value_type));

    // region: cabecera
    Mapa m;
    for (long k = 1; k <= 7; ++k) m[k] = k * k;
    const Base* fin = nodo_de(m.end());
    // endregion
    const auto dentro = reinterpret_cast<const std::byte*>(fin) - reinterpret_cast<const std::byte*>(&m);
    std::printf("\nel nodo de end() está %s, en el byte %td\n",
                dentro >= 0 && dentro < std::ssize(std::as_bytes(std::span(&m, 1))) ? "dentro del propio map" : "fuera", dentro);
    std::printf("  su padre es la raíz, la clave %ld\n", clave(fin->_M_parent));
    std::printf("  su izquierdo, la menor, la %ld\n", clave(fin->_M_left));
    std::printf("  su derecho, la mayor, la %ld\n", clave(fin->_M_right));
    std::printf("  y el padre de la raíz es él: %s\n", fin->_M_parent->_M_parent == fin ? "sí" : "no");
}
