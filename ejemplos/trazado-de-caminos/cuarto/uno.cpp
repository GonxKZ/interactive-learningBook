// Un camino, contado rebote a rebote.
#include "caminos.hpp"

const char* que_es(const Cuarto& cuarto, const Choque& c) {
    if (c.emite > 0) return "la lámpara";
    if (c.de.material == Material::vidrio) return "el vidrio";
    if (c.de.material == Material::metal) return "el metal";
    if (c.de.radio == 1 && c.de.centro.x < 0) return "la mate";
    if (c.normal.y > 0.99F && c.sitio.y < 0.01F) return "el suelo";
    if (c.normal.y < -0.99F) return "el techo";
    if (c.normal.x > 0.99F) return "la pared roja";
    if (c.normal.x < -0.99F) return "la pared azul";
    return cuarto.paredes.empty() ? "" : "otra pared";
}

// printf cuenta bytes, y las tildes ocupan dos.
void columna(const char* texto, int ancho) {
    for (const char* p = texto; *p != 0; ++p) ancho -= (*p & 0xC0) != 0x80;
    std::printf("%s%*s", texto, ancho, "");
}

int main() {
    const Cuarto cuarto = cuarto_con_lampara(1);
    // Se busca un camino que dé cuatro rebotes en sitios opacos y acabe en la lámpara.
    for (std::uint64_t semilla = 1;; ++semilla) {
        Azar azar(semilla);
        Rayo rayo = rayo_del_cuarto(20 + 30 * azar(), 12 + 10 * azar(), 72, 24);
        Vec queda = {1, 1, 1};
        std::vector<Choque> sitios;
        std::vector<Vec> quedan;
        while (sitios.size() < 6) {
            Choque c;
            if (!busca(cuarto, rayo, c)) break;
            sitios.push_back(c);
            quedan.push_back(queda);
            if (c.emite > 0 || c.de.material == Material::vidrio) break;
            const Rebote r = elige(cuarto, c, rayo.direccion, azar);
            if (!r.sigue) break;
            queda = queda * r.cuanto;
            rayo = {c.sitio, r.direccion};
        }
        if (sitios.size() != 5 || sitios.back().emite == 0) continue;
        const Vec llega = quedan.back() * sitios.back().emite;
        if (sitios[0].normal.y < 0.99F || sitios[1].normal.x < 0.99F || brillo(llega) < 0.5F) continue;
        std::printf("camino %d\n", static_cast<int>(semilla));
        std::printf("da en               a       queda rojo  verde   azul     luz\n");
        Vec antes = {0, 1.9F, 6.8F};
        for (std::size_t i = 0; i < sitios.size(); ++i) {
            const Choque& c = sitios[i];
            columna(que_es(cuarto, c), 15);
            std::printf("  %4.1f m        %6.2f %6.2f %6.2f   %5.1f\n", largo(c.sitio - antes),
                        quedan[i].x, quedan[i].y, quedan[i].z, c.emite);
            antes = c.sitio;
        }
        std::printf("al ojo le llega          %6.2f %6.2f %6.2f\n", llega.x, llega.y, llega.z);
        return 0;
    }
}
