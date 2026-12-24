#include <cstdint>
#include <utility>

struct Por {
    int veces;
    int operator()(int n) const { return n * veces; }
};

template <typename Callable, typename... Params>
int callback_fn(intptr_t callable, Params... params) {
    return (*reinterpret_cast<Callable*>(callable))(
        std::forward<Params>(params)...);
}

template int callback_fn<Por>(intptr_t, int);
