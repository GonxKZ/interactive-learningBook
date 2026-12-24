#pragma once
#include <exception>
#include <future>
#include <optional>
#include <thread>
#include <type_traits>

// region: planificador
/** Un planificador que abre un hilo para cada trabajo. */
struct EnOtroHilo {};

struct Empezar {
    using Valor = void;

    template <class Receptor>
    struct Operacion {
        Receptor receptor;
        std::jthread hilo;
        void start() {
            hilo = std::jthread([this] { receptor.set_value(); });
        }
    };

    template <class Receptor>
    Operacion<Receptor> connect(Receptor receptor) const { return {receptor, {}}; }
};

inline Empezar schedule(EnOtroHilo) { return {}; }
// endregion

// region: then
template <class F, class V>
struct Da : std::invoke_result<F, V> {};
template <class F>
struct Da<F, void> : std::invoke_result<F> {};

/** Lo que manda `anterior`, después de pasarlo por `f`. */
template <class Emisor, class F>
struct Despues {
    using Valor = Da<F, typename Emisor::Valor>::type;
    Emisor anterior;
    F f;

    template <class Siguiente>
    struct Receptor {
        F f;
        Siguiente siguiente;
        template <class... V>
        void set_value(V... v) {
            try {
                siguiente.set_value(f(v...));
            } catch (...) {
                siguiente.set_error(std::current_exception());
            }
        }
        void set_error(std::exception_ptr error) { siguiente.set_error(error); }
    };

    template <class Siguiente>
    auto connect(Siguiente siguiente) const { return anterior.connect(Receptor<Siguiente>{f, siguiente}); }
};

template <class Emisor, class F>
Despues<Emisor, F> then(Emisor anterior, F f) { return {anterior, f}; }
// endregion

// region: esperar
/** El último receptor de la cadena. Deja lo que llegue donde lo está esperando el otro hilo. */
template <class V>
struct Buzon {
    std::promise<V>* promesa;
    void set_value(V v) { promesa->set_value(v); }
    void set_error(std::exception_ptr error) { promesa->set_exception(error); }
};

template <class Emisor>
auto sync_wait(Emisor emisor) {
    using Valor = Emisor::Valor;
    std::promise<Valor> promesa;
    std::future<Valor> llegada = promesa.get_future();
    auto operacion = emisor.connect(Buzon<Valor>{&promesa});
    operacion.start();
    return llegada.get();
}
// endregion
