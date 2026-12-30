#include <experimental/simd>
namespace stdx = std::experimental;

// region: suma
using Vector = stdx::native_simd<float>;

float suma(const float* v, int n) {
    constexpr int carriles = Vector::size();
    Vector totales = 0;
    int i = 0;
    for (; i + carriles <= n; i += carriles)
        totales += Vector(v + i, stdx::element_aligned);
    const Vector numero_de_carril([](int carril) { return carril; });
    Vector ultimos = 0;
    where(numero_de_carril < n - i, ultimos).copy_from(v + i, stdx::element_aligned);
    return stdx::reduce(totales + ultimos);
}
// endregion
