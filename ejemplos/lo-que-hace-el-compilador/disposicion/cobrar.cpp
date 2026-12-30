#include "pedidos.hpp"

// region: cobrar
int cobrar(const Pedido& p, Avisos& avisos) {
    int unidades = p.unidades;
    if (unidades > p.existencias) {     // no quedan tantas
        const int n = avisos.cuantos++ & 255;
        avisos.faltan[n] = unidades - p.existencias;
        avisos.precio[n] = p.precio;
        unidades = p.existencias;
    }
    int total = unidades * p.precio;
    if (p.vale != 0) {                  // trae un vale
        total -= total * p.vale / 100;
    }
    if (p.pais != espana) {             // va fuera
        total += 900 + unidades * (p.pais % 7) * 15;
        total = (total + 99) / 100 * 100;
    }
    return total;
}
// endregion
