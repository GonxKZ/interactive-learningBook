#include <coroutine>

struct Figura {
    __device__ virtual ~Figura() {}
};
struct Circulo : Figura {};

struct Tarea {
    struct promise_type {
        __host__ __device__ Tarea get_return_object() { return {}; }
        __host__ __device__ std::suspend_never initial_suspend() { return {}; }
        __host__ __device__ std::suspend_never final_suspend() noexcept { return {}; }
        __host__ __device__ void return_void() {}
        __host__ __device__ void unhandled_exception() {}
    };
};

// region: falta
#if CUAL == 1
__device__ void prueba() { try { } catch (...) { } }
#elif CUAL == 2
__device__ bool es_circulo(Figura *f) { return dynamic_cast<Circulo *>(f) != nullptr; }
#elif CUAL == 3
__device__ Tarea espera() { co_return; }
#elif CUAL == 4
__device__ int cuenta() { thread_local int n = 0; return ++n; }
#elif CUAL == 5
__device__ long double mitad(long double x) { return x / 2; }
#endif
// endregion
