#include <algorithm>
#include <print>
#include <vector>

constexpr int VIAJE = 3;   // pasos que tarda un mensaje en cruzar la red
constexpr int PUERTA = 5;  // en qué metro está

struct Estado {
    int x = 0;
    bool cerrada = false;
};

// region: orden
// Un metro a la derecha. Es la misma función en el servidor y en el cliente.
Estado orden(Estado e) {
    e.x = e.cerrada ? std::min(e.x + 1, PUERTA) : e.x + 1;
    return e;
}
// endregion

int main() {
    std::vector<Estado> servidor{{}};  // servidor[n]: cómo estaba después de n órdenes
    std::println("paso  servidor  sin predecir  prediciendo");
    for (int paso = 1; paso <= 13; paso++) {
        // Al servidor le llega la orden que se mandó hace VIAJE pasos.
        if (paso > VIAJE) {
            Estado e = servidor.back();
            if (paso == 7) e.cerrada = true;  // otra persona cierra la puerta
            servidor.push_back(orden(e));
        }
        // region: cliente
        // Al cliente le llega cómo estaba el servidor hace VIAJE pasos.
        int atendidas = std::max(0, paso - 2 * VIAJE);
        Estado visto = servidor[atendidas];
        // Y encima repite las órdenes que ha mandado y aún no salen en ese estado.
        Estado predicho = visto;
        for (int n = atendidas; n < paso; n++) predicho = orden(predicho);
        // endregion
        std::println("{:3} {:8} {:11} {:12}", paso, servidor.back().x, visto.x, predicho.x);
    }
}
