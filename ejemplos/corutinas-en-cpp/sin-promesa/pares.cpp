#include <coroutine>

// region: tipo
struct lista {
#ifdef CON_PROMESA
    struct promise_type {};
#endif
};

lista pares() {
    for (int n = 0;; n += 2) co_yield n;
}
// endregion
