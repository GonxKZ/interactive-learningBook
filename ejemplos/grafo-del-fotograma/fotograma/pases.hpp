// Los doce pases de un fotograma con sombreado diferido, a 1920 × 1080.
#pragma once
#include "escena.hpp"

enum class Humo { no, lee, cambia };
// Qué mira la oclusión, y si va antes o después de la geometría.
enum class Oclusion { con_normales, sin_normales, antes };
struct Ajustes {
    int ancho = 1920, alto = 1080, sombra = 2048;
    bool revisa = false;  // enseña las normales en vez de la imagen
    bool dos_colas = false;
    Humo humo = Humo::no;
    Oclusion oclusion = Oclusion::con_normales;
    bool directo = false;  // `alisar` pinta ya en la pantalla
};

namespace pintar {

// El mapa de sombras mira la escena desde el sol, sin perspectiva.
constexpr float MEDIO = 9;  // la mitad de lo que abarca
inline const Tres DE_LADO = unidad(cruz({0, 1, 0}, SOL));
inline const Tres HACIA_ARRIBA = cruz(SOL, DE_LADO);
constexpr Tres EN_MEDIO{0.5f, 0, 6};

inline auto sombras(Handle h) {
    return [=](Memoria& m, Banda banda) {
        const auto mapa = ver<float>(m, h);
        const float paso = 2 * MEDIO / float(mapa.ancho);
        for (int y = banda.desde(mapa.alto); y < banda.hasta(mapa.alto); ++y)
            for (int x = 0; x < mapa.ancho; ++x) {
                const Tres p = EN_MEDIO + SOL * 40.0f +
                               DE_LADO * ((float(x) + 0.5f) * paso - MEDIO) +
                               HACIA_ARRIBA * ((float(y) + 0.5f) * paso - MEDIO);
                mapa(x, y) = choca(p, SOL * -1.0f).first;
            }
    };
}

inline auto profundidad(Handle h) {
    return [=](Memoria& m, Banda banda) {
        const auto z = ver<float>(m, h);
        for (int y = banda.desde(z.alto); y < banda.hasta(z.alto); ++y)
            for (int x = 0; x < z.ancho; ++x)
                z(x, y) = choca(OJO, rayo(x, y, z.ancho, z.alto)).first;
    };
}

inline std::uint8_t byte(float v) {
    return std::uint8_t(std::clamp(v, 0.0f, 1.0f) * 255.0f + 0.5f);
}
inline Cuatro bytes(Tres v, float w = 1) {
    return {byte(v.x), byte(v.y), byte(v.z), byte(w)};
}

// Pinta cada superficie solo donde coincide con la profundidad guardada.
inline auto geometria(Handle hz, Handle hc, Handle hn, Handle hm) {
    return [=](Memoria& m, Banda banda) {
        const auto z = ver<float>(m, hz);
        const auto color = ver<Cuatro>(m, hc);
        const auto normal = ver<Cuatro>(m, hn);
        const auto material = ver<Cuatro>(m, hm);
        for (int y = banda.desde(z.alto); y < banda.hasta(z.alto); ++y)
            for (int x = 0; x < z.ancho; ++x) {
                const Tres dir = rayo(x, y, z.ancho, z.alto);
                const auto [t, cual] = choca(OJO, dir);
                if (t >= LEJOS || t != z(x, y)) {
                    color(x, y) = normal(x, y) = material(x, y) = {};
                    continue;
                }
                const Tres p = OJO + dir * t;
                Tres c{0.55f, 0.52f, 0.48f}, n{0, 1, 0};
                float pulido = 0.1f;
                if (cual >= 0) {
                    const Bola& bola = BOLAS[std::size_t(cual)];
                    c = bola.color;
                    n = (p - bola.centro) * (1 / bola.radio);
                    pulido = 0.7f;
                } else if ((int(std::floor(p.x)) + int(std::floor(p.z))) & 1) {
                    c = c * 0.7f;
                }
                color(x, y) = bytes(c);
                normal(x, y) = bytes(n * 0.5f + Tres{0.5f, 0.5f, 0.5f});
                material(x, y) = bytes({pulido, 0, 0});
            }
    };
}

// Cuánto tapan las cosas de al lado: cuántos de doce vecinos están delante.
inline auto oclusion(Handle hz, Handle hn, Handle ho) {
    return [=](Memoria& m, Banda banda) {
        const auto z = ver<float>(m, hz);
        const bool mira = hn.version >= 0;
        const auto normal = mira ? ver<Cuatro>(m, hn) : Vista<Cuatro>{};
        const auto tapa = ver<std::uint8_t>(m, ho);
        const int lejos = std::max(1, z.alto / 60);
        for (int y = banda.desde(z.alto); y < banda.hasta(z.alto); ++y)
            for (int x = 0; x < z.ancho; ++x) {
                const float aqui = z(x, y);
                int delante = 0;
                for (int i = 0; i < 12; ++i) {
                    const float giro = float(i) * 2.399f;
                    const float r = float(lejos) * float(i + 1) / 12;
                    const float d = aqui - z.borde(x + int(r * std::cos(giro)),
                                                   y + int(r * std::sin(giro)));
                    if (d > 0.03f && d < 0.8f) ++delante;
                }
                // region: nada
                // Al cielo no se le pone oclusión.
                const bool nada = mira ? normal(x, y)[3] == 0
                                       : aqui >= LEJOS;
                // endregion
                tapa(x, y) = nada ? 255 : std::uint8_t(255 - 17 * delante);
            }
    };
}

inline auto difuminar(Handle de, Handle a) {
    return [=](Memoria& m, Banda banda) {
        const auto antes = ver<std::uint8_t>(m, de);
        const auto luego = ver<std::uint8_t>(m, a);
        for (int y = banda.desde(luego.alto); y < banda.hasta(luego.alto); ++y)
            for (int x = 0; x < luego.ancho; ++x) {
                int suma = 0;
                for (int j = -2; j <= 2; ++j)
                    for (int i = -2; i <= 2; ++i)
                        suma += antes.borde(x + i, y + j);
                luego(x, y) = std::uint8_t(suma / 25);
            }
    };
}

inline Luz luz_de(Tres c) {
    return {std::float16_t(c.x), std::float16_t(c.y), std::float16_t(c.z),
            std::float16_t(1)};
}
inline Tres tres(const Luz& l) {
    return {float(l[0]), float(l[1]), float(l[2])};
}

struct DeGeometria {
    Handle z, color, normal, material;
};

inline auto iluminar(DeGeometria g, Handle hs, Handle ho, Handle hl) {
    return [=](Memoria& m, Banda banda) {
        const auto z = ver<float>(m, g.z);
        const auto color = ver<Cuatro>(m, g.color);
        const auto normal = ver<Cuatro>(m, g.normal);
        const auto material = ver<Cuatro>(m, g.material);
        const auto mapa = ver<float>(m, hs);
        const auto tapa = ver<std::uint8_t>(m, ho);
        const auto luz = ver<Luz>(m, hl);
        for (int y = banda.desde(z.alto); y < banda.hasta(z.alto); ++y)
            for (int x = 0; x < z.ancho; ++x) {
                const Tres dir = rayo(x, y, z.ancho, z.alto);
                if (!(z(x, y) < LEJOS)) {
                    luz(x, y) = luz_de({0.35f, 0.55f, 0.95f});
                    continue;
                }
                const Tres p = OJO + dir * z(x, y);
                const Cuatro b = normal(x, y), c = color(x, y);
                const Tres n = unidad(Tres{float(b[0]), float(b[1]),
                                           float(b[2])} * (2 / 255.0f) -
                                      Tres{0.999f, 0.999f, 0.999f});
                // ¿Llega el sol hasta aquí?
                const Tres q = p - EN_MEDIO;
                const float a_texel = float(mapa.ancho) / (2 * MEDIO);
                const int u = int((punto(q, DE_LADO) + MEDIO) * a_texel);
                const int v = int((punto(q, HACIA_ARRIBA) + MEDIO) * a_texel);
                const float al_sol = 40 - punto(q, SOL);
                const bool fuera = std::min(u, v) < 0 ||
                                   std::max(u, v) >= mapa.ancho;
                const bool llega = fuera || mapa(u, v) > al_sol - 0.05f;
                const float de_cara = std::max(0.0f, punto(n, SOL));
                const float brillo = std::pow(
                    std::max(0.0f, punto(n, unidad(SOL - dir))), 60.0f);
                const float sol = llega ? 2.2f * de_cara : 0;
                const float cielo = 0.45f * float(tapa(x, y)) / 255;
                const float pulido = float(material(x, y)[0]) / 255;
                const Tres tinte = Tres{float(c[0]), float(c[1]),
                                        float(c[2])} * (1 / 255.0f);
                luz(x, y) =
                    luz_de(tinte * (sol + cielo) +
                           Tres{1, 1, 1} * (llega ? 6 * pulido * brillo : 0));
            }
    };
}

// Lo que está lejos del punto al que se enfoca se mezcla con sus vecinos.
inline auto desenfocar(Handle hz, Handle de, Handle a) {
    return [=](Memoria& m, Banda banda) {
        const auto z = ver<float>(m, hz);
        const auto antes = ver<Luz>(m, de);
        const auto luego = ver<Luz>(m, a);
        for (int y = banda.desde(z.alto); y < banda.hasta(z.alto); ++y)
            for (int x = 0; x < z.ancho; ++x) {
                const float fuera = std::abs(z(x, y) - 8) / 8;
                const int r = int(std::clamp(fuera, 0.0f, 1.0f) * 3);
                Tres suma;
                for (int j = -r; j <= r; ++j)
                    for (int i = -r; i <= r; ++i)
                        suma = suma + tres(antes.borde(x + i, y + j));
                luego(x, y) = luz_de(suma * (1.0f / float((2 * r + 1) * (2 * r + 1))));
            }
    };
}

// Lo que deslumbra, a la mitad de tamaño.
inline auto brillos(Handle de, Handle a) {
    return [=](Memoria& m, Banda banda) {
        const auto antes = ver<Luz>(m, de);
        const auto luego = ver<Luz>(m, a);
        for (int y = banda.desde(luego.alto); y < banda.hasta(luego.alto); ++y)
            for (int x = 0; x < luego.ancho; ++x) {
                Tres suma;
                for (int j = -2; j <= 2; ++j)
                    for (int i = -2; i <= 2; ++i) {
                        const Tres l = tres(antes.borde(2 * x + 4 * i, 2 * y + 4 * j));
                        const float sobra =
                            std::max(0.0f, std::max({l.x, l.y, l.z}) - 1.2f);
                        suma = suma + l * std::min(1.0f, sobra);
                    }
                luego(x, y) = luz_de(suma * (1 / 25.0f));
            }
    };
}

// Unas motas de humo, solo donde no hay nada delante.
inline auto humo(Handle hz, Handle hh) {
    return [=](Memoria& m, Banda banda) {
        const auto z = ver<float>(m, hz);
        const auto mota = ver<Luz>(m, hh);
        const int alto = mota.alto, ancho = mota.ancho;
        for (int y = banda.desde(alto); y < banda.hasta(alto); ++y)
            for (int x = 0; x < ancho; ++x) {
                float suma = 0;
                for (int i = 0; i < 40; ++i) {
                    const float lejos = 4 + float(i % 9);
                    const float dx = float(x) / float(ancho) -
                                     (0.3f + 0.4f * std::sin(float(i) * 1.7f));
                    const float dy = float(y) / float(alto) -
                                     (0.5f + 0.2f * std::cos(float(i) * 2.3f));
                    const float r = 0.25f / lejos;
                    const float d2 = dx * dx + dy * dy;
                    if (d2 < r * r && lejos < z(2 * x, 2 * y))
                        suma += 0.2f * (1 - d2 / (r * r));
                }
                mota(x, y) = luz_de({suma, suma, suma});
            }
    };
}

inline auto tono(Handle hl, Handle hb, Handle hh, Handle hi) {
    return [=](Memoria& m, Banda banda) {
        const auto luz = ver<Luz>(m, hl);
        const auto brillo = ver<Luz>(m, hb);
        const auto imagen = ver<Cuatro>(m, hi);
        const bool hay = hh.version >= 0;
        const auto motas = hay ? ver<Luz>(m, hh) : Vista<Luz>{};
        const auto pasa = [](float v) {
            return std::pow(v / (1 + v), 1 / 2.2f);
        };
        for (int y = banda.desde(luz.alto); y < banda.hasta(luz.alto); ++y)
            for (int x = 0; x < luz.ancho; ++x) {
                Tres c =
                    tres(luz(x, y)) * 1.6f + tres(brillo.borde(x / 2, y / 2));
                if (hay) c = c + tres(motas.borde(x / 2, y / 2));
                imagen(x, y) = bytes({pasa(c.x), pasa(c.y), pasa(c.z)});
            }
    };
}

// Donde hay un escalón, mezcla con los vecinos.
inline auto alisar(Handle de, Handle a) {
    return [=](Memoria& m, Banda banda) {
        const auto antes = ver<Cuatro>(m, de);
        const auto luego = ver<Cuatro>(m, a);
        for (int y = banda.desde(luego.alto); y < banda.hasta(luego.alto); ++y)
            for (int x = 0; x < luego.ancho; ++x) {
                const std::array<Cuatro, 5> cruz{
                    antes(x, y), antes.borde(x - 1, y), antes.borde(x + 1, y),
                    antes.borde(x, y - 1), antes.borde(x, y + 1)};
                int alto = 0, bajo = 255;
                for (const Cuatro& c : cruz)
                    alto = std::max<int>(alto, c[1]), bajo = std::min<int>(bajo, c[1]);
                luego(x, y) = cruz[0];
                if (alto - bajo < 24) continue;
                for (std::size_t k = 0; k < 3; ++k) {
                    int suma = 4 * cruz[0][k];
                    for (std::size_t i = 1; i < 5; ++i) suma += cruz[i][k];
                    luego(x, y)[k] = std::uint8_t(suma / 8);
                }
            }
    };
}

// region: copiar
inline auto copiar(Handle de, Handle a) {
    return [=](Memoria& m, Banda banda) {
        const auto antes = ver<Cuatro>(m, de);
        const auto luego = ver<Cuatro>(m, a);
        const int hasta = banda.hasta(luego.alto);
        for (int y = banda.desde(luego.alto); y < hasta; ++y)
            for (int x = 0; x < luego.ancho; ++x)
                luego(x, y) = antes(x, y);
    };
}
// endregion

}  // namespace pintar

// Declara el fotograma entero. Todavía no se pinta nada.
inline void fotograma(Grafo& g, const Ajustes& a) {
    const auto de = [&](int bytes) { return Textura{a.ancho, a.alto, bytes}; };
    using Obra = Grafo::Obra;
    const Handle pantalla = g.trae("pantalla", de(4));

    Handle sombras;
    const auto pon_sombras = [&] {
        g.pase("sombras", [&](Obra& obra) {
            sombras = obra.crea("mapa de sombras", {a.sombra, a.sombra, 4});
            return pintar::sombras(sombras);
        });
    };
    if (!a.dos_colas) pon_sombras();
    Handle z;
    g.pase("profundidad", [&](Obra& obra) {
        z = obra.crea("profundidad", de(4));
        return pintar::profundidad(z);
    });
    // region: humo
    Handle motas;
    if (a.humo != Humo::no)
        g.pase("humo", [&](Obra& obra) {
            if (a.humo == Humo::lee)
                obra.lee(z);
            else
                z = obra.cambia(z);
            motas = obra.crea("humo", {a.ancho / 2, a.alto / 2, 8});
            return pintar::humo(z, motas);
        });
    // endregion
    Handle tapa, tapa_suave;
    const auto pon_oclusion = [&](Handle normales) {
        g.pase("oclusión", [&](Obra& obra) {
            obra.lee(z);
            if (normales.version >= 0) obra.lee(normales);
            if (a.dos_colas) obra.aparte();
            tapa = obra.crea("oclusión", de(1));
            return pintar::oclusion(z, normales, tapa);
        });
        g.pase("difuminar", [&](Obra& obra) {
            obra.lee(tapa);
            if (a.dos_colas) obra.aparte();
            tapa_suave = obra.crea("oclusión suave", de(1));
            return pintar::difuminar(tapa, tapa_suave);
        });
    };
    if (a.oclusion == Oclusion::antes) pon_oclusion({});
    // region: geometria
    Handle color, normal, material;
    g.pase("geometría", [&](Obra& obra) {
        obra.lee(z);
        color = obra.crea("color", de(4));
        normal = obra.crea("normales", de(4));
        material = obra.crea("material", de(4));
        return pintar::geometria(z, color, normal, material);
    });
    // endregion
    if (a.oclusion == Oclusion::con_normales) pon_oclusion(normal);
    if (a.oclusion == Oclusion::sin_normales) pon_oclusion({});
    if (a.dos_colas) pon_sombras();
    // region: iluminar
    Handle luz;
    g.pase("iluminar", [&](Obra& obra) {
        for (const Handle h :
             {z, color, normal, material, sombras, tapa_suave})
            obra.lee(h);
        luz = obra.crea("luz", de(8));
        return pintar::iluminar({z, color, normal, material}, sombras,
                                tapa_suave, luz);
    });
    // endregion
    Handle enfocada;
    g.pase("desenfocar", [&](Obra& obra) {
        obra.lee(z);
        obra.lee(luz);
        enfocada = obra.crea("luz enfocada", de(8));
        return pintar::desenfocar(z, luz, enfocada);
    });
    Handle brillo;
    g.pase("brillos", [&](Obra& obra) {
        obra.lee(enfocada);
        brillo = obra.crea("brillos", {a.ancho / 2, a.alto / 2, 8});
        return pintar::brillos(enfocada, brillo);
    });
    Handle imagen;
    g.pase("tono", [&](Obra& obra) {
        obra.lee(enfocada);
        obra.lee(brillo);
        if (motas.version >= 0) obra.lee(motas);
        imagen = obra.crea("imagen", de(4));
        return pintar::tono(enfocada, brillo, motas, imagen);
    });
    Handle lisa;
    g.pase("alisar", [&](Obra& obra) {
        obra.lee(imagen);
        lisa = obra.crea("imagen lisa", de(4));
        return pintar::alisar(imagen, lisa);
    });
    // region: revisar
    Handle vista;
    g.pase("ver normales", [&](Obra& obra) {
        obra.lee(normal);
        vista = obra.crea("vista de normales", de(4));
        return pintar::copiar(normal, vista);
    });
    // endregion
    // region: mover
    if (a.directo) {
        g.mueve(lisa, pantalla);
        return;
    }
    // endregion
    // region: presentar
    const Handle final = a.revisa ? vista : lisa;
    g.pase("presentar", [&](Obra& obra) {
        obra.lee(final);
        return pintar::copiar(final, obra.cambia(pantalla));
    });
    // endregion
}
