// Reducido de llvm/ADT/STLFunctionalExtras.h, de LLVM 21.1.8.
// Licencia Apache 2.0 con la excepción de LLVM.
#include <cstdint>
#include <print>
#include <type_traits>
#include <utility>

template <typename Fn> class function_ref;

template <typename Ret, typename... Params>
class function_ref<Ret(Params...)> {
    Ret (*callback)(intptr_t callable, Params... params) = nullptr;
    intptr_t callable;

    template <typename Callable>
    static Ret callback_fn(intptr_t callable, Params... params) {
        return (*reinterpret_cast<Callable*>(callable))(
            std::forward<Params>(params)...);
    }

public:
    template <typename Callable>
    function_ref(Callable&& callable)
        : callback(callback_fn<std::remove_reference_t<Callable>>),
          callable(reinterpret_cast<intptr_t>(&callable)) {}

    Ret operator()(Params... params) const {
        return callback(callable, std::forward<Params>(params)...);
    }
};

int main() {
    int veces = 3;
#ifdef TEMPORAL
    function_ref<int(int)> f = [veces](int n) { return n * veces; };
#else
    auto por = [veces](int n) { return n * veces; };
    function_ref<int(int)> f = por;
#endif
    std::println("{}", f(14));
}
