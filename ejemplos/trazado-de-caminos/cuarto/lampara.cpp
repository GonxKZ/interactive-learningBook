// Un sitio del suelo y otro del metal, y tres maneras de buscar la lámpara.
#include "caminos.hpp"

enum class Modo { material, lampara, mitad };

// region: una-muestra
// La luz de la lámpara que sale de un sitio hacia el ojo, con una muestra.
float una(const Cuarto& cuarto, const Choque& donde, Vec llega, Modo modo,
          Azar& azar) {
    const auto [eje, rugosidad] = lobulo(donde, llega);
    const Pared& lampara = cuarto.lampara;

    const float a_la_lampara = modo == Modo::material  ? 0.0F
                               : modo == Modo::lampara ? 1.0F
                                                       : 0.5F;
    const Vec hacia = azar() < a_la_lampara
                          ? hacia_la_lampara(lampara, donde.sitio, azar)
                          : unidad(eje + en_la_esfera(azar) * rugosidad);
    if (punto(hacia, donde.normal) <= 0) return 0;

    const float del_material =
        densidad_del_material(rugosidad, eje, hacia);
    const float de_la_lampara =
        densidad_de_la_lampara(lampara, donde.sitio, hacia);
    // Lo probable que era sacar esta dirección, viniera de donde viniera.
    const float densidad =
        a_la_lampara * de_la_lampara + (1 - a_la_lampara) * del_material;

    if (densidad <= 0) return 0;

    Choque cerca;
    if (!busca(cuarto, {donde.sitio, hacia}, cerca)) return 0;
    return brillo(donde.de.color) * del_material * cerca.emite / densidad;
}
// endregion

int main() {
    std::printf("fallo de una muestra, en tanto por ciento de la luz que hay\n\n");
    std::printf("lado de la lámpara       material   lámpara   mitad y mitad      luz\n");
    for (const bool metal : {false, true})
        for (float lado : {2.0F, 0.5F, 0.1F}) {
            const Cuarto cuarto = cuarto_con_lampara(lado);
            const Vec ojo = {0, 1.9F, 6.8F};
            // En el metal se busca el sitio que refleja el centro de la lámpara.
            Vec apunta = {0.6F, 0, 2.5F};
            if (metal) {
                const Vec centro = cuarto.canicas[2].centro;
                const Vec luz = {0, 3.99F, 0.5F};
                Vec n = unidad(unidad(ojo - centro) + unidad(luz - centro));
                for (int i = 0; i < 50; ++i) {
                    const Vec s = centro + n;
                    n = unidad(unidad(ojo - s) + unidad(luz - s));
                }
                apunta = centro + n;
            }
            const Rayo rayo = {ojo, unidad(apunta - ojo)};
            Choque donde;
            busca(cuarto, rayo, donde);
            const int n = 4'000'000, tandas = 64;
            double fallos[3], luz = 0;
            // La referencia es la media de la que menos falla.
            for (const Modo modo : {Modo::mitad, Modo::material, Modo::lampara}) {
                std::vector<double> sumas(tandas), cuadrados(tandas);
                por_filas(tandas, [&](int t) {
                    Azar azar(static_cast<std::uint64_t>(11 + t));
                    for (int i = 0; i < n / tandas; ++i) {
                        const double l = una(cuarto, donde, rayo.direccion, modo, azar);
                        sumas[static_cast<std::size_t>(t)] += l;
                        cuadrados[static_cast<std::size_t>(t)] += l * l;
                    }
                });
                double suma = 0, cuadrado = 0;
                for (int t = 0; t < tandas; ++t) {
                    suma += sumas[static_cast<std::size_t>(t)];
                    cuadrado += cuadrados[static_cast<std::size_t>(t)];
                }
                const double media = suma / n;
                if (modo == Modo::mitad) luz = media;
                fallos[static_cast<int>(modo)] = 100 * std::sqrt(std::max(0.0, cuadrado / n - media * media)) / luz;
            }
            std::printf("%s  %.1f          %8.0f   %7.0f   %13.0f   %6.3f\n", metal ? "en el metal" : "en el suelo",
                        lado, fallos[0], fallos[1], fallos[2], luz);
        }
}
