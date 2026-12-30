#include <memory>
#include <new>

constexpr int colocar() {
    std::allocator<int> reserva;
    int* sitio = reserva.allocate(1);
    new (sitio) int(7);
    int valor = *sitio;
    reserva.deallocate(sitio, 1);
    return valor;
}
static_assert(colocar() == 7);
