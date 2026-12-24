#include "emisores.hpp"

#include <cstdio>
#include <stdexcept>

// region: upon-error
/** Deja pasar los valores. Si llega un error, manda en su lugar lo que diga `f`. */
template <class Emisor, class F>
struct SiFalla {
    using Valor = Emisor::Valor;
    Emisor anterior;
    F f;

    template <class Siguiente>
    struct Receptor {
        F f;
        Siguiente siguiente;
        void set_value(Valor v) { siguiente.set_value(v); }
        void set_error(std::exception_ptr error) {
            try {
                siguiente.set_value(f(error));
            } catch (...) {
                siguiente.set_error(std::current_exception());
            }
        }
    };

    template <class Siguiente>
    auto connect(Siguiente siguiente) const { return anterior.connect(Receptor<Siguiente>{f, siguiente}); }
};

template <class Emisor, class F>
SiFalla<Emisor, F> upon_error(Emisor anterior, F f) { return {anterior, f}; }
// endregion

int main() {
    // region: usar
    auto leer = then(schedule(EnOtroHilo{}), [] { return throw std::runtime_error("no hay archivo"), 7; });
    auto con_recambio = upon_error(leer, [](std::exception_ptr) { return 100; });
    auto doble = then(con_recambio, [](int x) { return 2 * x; });
    std::printf("%d\n", sync_wait(doble));
    // endregion
}
