// Un camino por punto y por fotograma, juntando los de antes y los de al lado.
#include "caminos.hpp"

constexpr int ancho = 144, alto = 48;

struct Sitio {       // lo que se sabe de cada punto sin tirar nada al azar
    Vec normal, color;
    Vec sitio;
    int cosa = 0;    // las paredes, cada canica o la lámpara
};
struct Memoria {     // lo que se guarda de un fotograma para el siguiente
    Vec luz;
    float media = 0, cuadrado = 0;  // del brillo, para saber cuánto baila
};

bool esta(int x, int y) { return x >= 0 && y >= 0 && x < ancho && y < alto; }
std::size_t donde(int x, int y) { return static_cast<std::size_t>(y * ancho + x); }

int que_cosa(const Choque& c) {
    if (c.emite > 0) return 4;
    if (c.de.radio == 0) return 0;
    return c.de.centro.x < 0 ? 1 : c.de.centro.x > 0 ? 3 : 2;
}

std::vector<Sitio> sitios(const Cuarto& cuarto) {
    std::vector<Sitio> s(static_cast<std::size_t>(ancho * alto));
    for (int y = 0; y < alto; ++y)
        for (int x = 0; x < ancho; ++x) {
            const Rayo r = rayo_del_cuarto(x + 0.5F, y + 0.5F, ancho, alto);
            Choque c;
            busca(cuarto, r, c);
            const bool mate = c.de.material == Material::mate && c.emite == 0;
            s[donde(x, y)] = {c.normal, mate ? c.de.color : Vec{1, 1, 1}, c.sitio, que_cosa(c)};
        }
    return s;
}

// Un camino por punto, partido por el color de lo que se ve.
std::vector<Vec> una_muestra(const Cuarto& cuarto, const std::vector<Sitio>& s, int muestras, std::uint64_t semilla) {
    std::vector<Vec> luz(s.size());
    por_filas(alto, [&](int y) {
        Cuenta cuenta;
        for (int x = 0; x < ancho; ++x) {
            Azar azar(semilla * 100'000 + donde(x, y) + 1);
            const Rayo r = rayo_del_cuarto(x + 0.5F, y + 0.5F, ancho, alto);
            Vec suma;
            for (int m = 0; m < muestras; ++m) suma = suma + camino(cuarto, r, {.ruleta = true}, azar, cuenta);
            const Vec c = s[donde(x, y)].color;
            luz[donde(x, y)] = suma * Vec{1 / c.x, 1 / c.y, 1 / c.z} * (1.0F / static_cast<float>(muestras));
        }
    });
    return luz;
}

struct Mota { Vec luz; float varianza; };

// La varianza de un punto, promediada con la de los ocho de alrededor.
float alrededor(const std::vector<Mota>& motas, int x, int y) {
    float suma = 0, pesan = 0;
    for (int j = -1; j <= 1; ++j)
        for (int i = -1; i <= 1; ++i) {
            if (!esta(x + i, y + j)) continue;
            const float p = (i == 0 ? 0.5F : 0.25F) * (j == 0 ? 0.5F : 0.25F);
            suma += p * motas[donde(x + i, y + j)].varianza;
            pesan += p;
        }
    return suma / pesan;
}

// Cuánto se parece el sitio de al lado, por lo que es, hacia dónde mira y dónde está.
float parecido(const Sitio& yo, const Sitio& el) {
    if (yo.cosa != el.cosa) return 0;
    const float mira = std::max(0.0F, punto(yo.normal, el.normal));
    const float plano = std::abs(punto(el.sitio - yo.sitio, yo.normal));
    return std::pow(mira, 128.0F) * std::exp(-plano / 0.05F);
}

// region: vuelta
// Una vuelta del filtro. Los vecinos se cogen a 1, 2, 4, 8 o 16 puntos.
std::vector<Mota> vuelta(const std::vector<Mota>& antes,
                         const std::vector<Sitio>& s, int salto) {
    constexpr float peso[] = {0.375F, 0.25F, 0.0625F};
    std::vector<Mota> salida(antes.size());
    por_filas(alto, [&](int y) {
        for (int x = 0; x < ancho; ++x) {
            const Sitio& yo = s[donde(x, y)];
            const float mio = brillo(antes[donde(x, y)].luz);
            const float baila = std::sqrt(alrededor(antes, x, y));
            const float tolera = 4 * baila + 1e-6F;
            Vec suma;
            float varianza = 0, total = 0;
            for (int j = -2; j <= 2; ++j)
                for (int i = -2; i <= 2; ++i) {
                    const int a = x + i * salto, b = y + j * salto;
                    if (!esta(a, b)) continue;
                    const Mota& vecina = antes[donde(a, b)];
                    // Cuenta menos si es otra superficie, o si su luz se
                    // aparta de la mía más de lo que suele bailar.
                    const float otra = std::abs(brillo(vecina.luz) - mio);
                    const float w = peso[std::abs(i)] * peso[std::abs(j)] *
                                    parecido(yo, s[donde(a, b)]) *
                                    std::exp(-otra / tolera);
                    suma = suma + vecina.luz * w;
                    varianza += vecina.varianza * w * w;
                    total += w;
                }
            salida[donde(x, y)] = {suma * (1 / total),
                                   varianza / (total * total)};
        }
    });
    return salida;
}
// endregion

// Un fotograma entero. Devuelve lo que se ve y deja la memoria para el siguiente.
struct Foto { std::vector<Vec> junta, limpia; };
Foto fotograma(const std::vector<Vec>& nueva, const std::vector<Sitio>& s, std::vector<Memoria>& memoria, int cual, bool con_filtro) {
    std::vector<Mota> motas(nueva.size());
    Foto foto{std::vector<Vec>(nueva.size()), {}};
    for (std::size_t i = 0; i < nueva.size(); ++i) {
        // region: tiempo
        const float van = static_cast<float>(cual + 1);
        const float parte = std::max(0.2F, 1 / van);
        const float b = brillo(nueva[i]);
        Memoria& m = memoria[i];
        m.luz = m.luz * (1 - parte) + nueva[i] * parte;
        m.media = m.media * (1 - parte) + b * parte;
        m.cuadrado = m.cuadrado * (1 - parte) + b * b * parte;
        // endregion
        motas[i] = {m.luz, std::max(0.0F, m.cuadrado - m.media * m.media)};
        foto.junta[i] = m.luz;
    }
    if (!con_filtro) return foto;
    if (cual < 4) {
        // Con tan pocos fotogramas lo que baila se mira en los vecinos.
        for (int y = 0; y < alto; ++y)
            for (int x = 0; x < ancho; ++x) {
                double a = 0, b = 0, n = 0;
                for (int j = -3; j <= 3; ++j)
                    for (int i = -3; i <= 3; ++i) {
                        if (!esta(x + i, y + j)) continue;
                        const float l = brillo(memoria[donde(x + i, y + j)].luz);
                        a += l; b += l * l; ++n;
                    }
                motas[donde(x, y)].varianza = static_cast<float>(std::max(0.0, b / n - a / n * a / n));
            }
    }
    for (int v = 0; v < 5; ++v) {
        motas = vuelta(motas, s, 1 << v);
        if (v == 0) for (std::size_t i = 0; i < motas.size(); ++i) memoria[i].luz = motas[i].luz;
    }
    foto.limpia.resize(nueva.size());
    for (std::size_t i = 0; i < motas.size(); ++i) foto.limpia[i] = motas[i].luz;
    return foto;
}

double fallo(const std::vector<Vec>& a, const std::vector<Vec>& buena, const std::vector<Sitio>& s) {
    double suma = 0, total = 0;
    for (std::size_t i = 0; i < a.size(); ++i) {
        const double d = brillo(a[i] * s[i].color) - brillo(buena[i] * s[i].color);
        suma += d * d;
        total += brillo(buena[i] * s[i].color);
    }
    const auto n = static_cast<double>(a.size());
    return 100 * std::sqrt(suma / n) / (total / n);
}

void ensena(const std::vector<Vec>& a, const std::vector<Sitio>& s) {
    Imagen i;
    for (int y = 0; y < i.alto; ++y)
        for (int x = 0; x < i.ancho; ++x) i.en(x, y) = a[donde(x * 2, y * 2)] * s[donde(x * 2, y * 2)].color;
    ensenar(i, 0.8F);
}

int main() {
    const Cuarto cuarto = cuarto_con_lampara(1);
    const auto s = sitios(cuarto);
    const auto buena = una_muestra(cuarto, s, 4096, 5000);
    const int tandas = 16, fotos = 12;
    std::vector<Vec> una, junta, limpia, media_una(s.size()), media_limpia(s.size());
    double fu = 0, fj = 0, fl = 0;
    for (int t = 0; t < tandas; ++t) {
        std::vector<Memoria> con(s.size()), sin(s.size());
        for (int f = 0; f < fotos; ++f) {
            una = una_muestra(cuarto, s, 1, static_cast<std::uint64_t>(t * 100 + f + 1));
            junta = fotograma(una, s, sin, f, false).junta;
            limpia = fotograma(una, s, con, f, true).limpia;
        }
        fu += fallo(una, buena, s) / tandas;
        fj += fallo(junta, buena, s) / tandas;
        fl += fallo(limpia, buena, s) / tandas;
        for (std::size_t i = 0; i < s.size(); ++i) {
            media_una[i] = media_una[i] + una[i] * (1.0F / tandas);
            media_limpia[i] = media_limpia[i] + limpia[i] * (1.0F / tandas);
        }
    }
    ensena(una, s);
    std::puts("");
    ensena(limpia, s);
    std::printf("\n                               fallo    media de 16\n");
    std::printf("un camino por punto          %6.1f %%      %6.1f %%\n", fu, fallo(media_una, buena, s));
    std::printf("juntando los fotogramas      %6.1f %%\n", fj);
    std::printf("y además con los vecinos     %6.1f %%      %6.1f %%\n", fl, fallo(media_limpia, buena, s));
    for (int m : {16, 64, 256, 1024}) std::printf("%4d caminos por punto       %6.1f %%\n", m, fallo(una_muestra(cuarto, s, m, 777), buena, s));

    // De qué puntos sale el fallo que no se va al promediar.
    const char* nombres[] = {"el suelo y las paredes", "la canica mate", "la de vidrio", "la de metal", "la lámpara"};
    double reparto[5] = {}, puntos[5] = {}, todo = 0;
    std::vector<double> cada;
    for (std::size_t i = 0; i < s.size(); ++i) {
        const double d = brillo(media_limpia[i] * s[i].color) - brillo(buena[i] * s[i].color);
        reparto[s[i].cosa] += d * d;
        ++puntos[s[i].cosa];
        todo += d * d;
        cada.push_back(d * d);
    }
    std::ranges::sort(cada, std::greater{});
    std::printf("\nde dónde sale el de la media filtrada\n");
    for (int i = 0; i < 5; ++i)
        std::printf("%5.0f %%  %s, %.0f puntos\n", 100 * reparto[i] / todo, nombres[i], puntos[i]);
    std::printf("%5.0f %%  los tres puntos que más fallan\n", 100 * (cada[0] + cada[1] + cada[2]) / todo);
}
