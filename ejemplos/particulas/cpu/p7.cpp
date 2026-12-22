// P7 · Bloques de dieciséis. Como un array por campo, pero en trozos: dieciséis x seguidas, dieciséis y
// seguidas… Cada campo de un bloque llena una línea de caché y un registro, y todo lo de una partícula
// queda cerca.
//
// Los bloques no respetan las celdas: donde acaba una empieza la siguiente. Por eso cada registro lleva
// una máscara con los carriles que son de la celda. Una celda que cae en dos bloques necesita dos registros,
// y trabajan menos carriles que en P6: unos tres de cada dieciséis.
#include <immintrin.h>

#include "rejilla.hpp"

// region: bloque
struct alignas(64) Bloque {
    float x[16], y[16], vx[16], vy[16];
    std::uint32_t id[16];
    float fx[16], fy[16];
};
static_assert(sizeof(Bloque) == 7 * 64);
// endregion

inline __mmask16 primeros(int cuantos) { return static_cast<__mmask16>((1u << cuantos) - 1u); }

inline __m512 cambiar_signo(__m512 a, __mmask16 donde) {
    const __m512i bit_de_signo = _mm512_set1_epi32(static_cast<int>(0x80000000u));
    __m512i bits = _mm512_castps_si512(a);
    return _mm512_castsi512_ps(_mm512_mask_xor_epi32(bits, donde, bits, bit_de_signo));
}

inline void mover_eje(float (&x)[16], float (&v)[16], __m512 aceleracion, float lado) {
    __m512 vi = _mm512_add_ps(_mm512_load_ps(v), _mm512_mul_ps(aceleracion, _mm512_set1_ps(DT)));
    __m512 xi = _mm512_add_ps(_mm512_load_ps(x), _mm512_mul_ps(vi, _mm512_set1_ps(DT)));
    __mmask16 antes = _mm512_cmp_ps_mask(xi, _mm512_setzero_ps(), _CMP_LT_OQ);
    xi = cambiar_signo(xi, antes);
    vi = cambiar_signo(vi, antes);
    __mmask16 despues = _mm512_cmp_ps_mask(xi, _mm512_set1_ps(lado), _CMP_GT_OQ);
    xi = _mm512_mask_sub_ps(xi, despues, _mm512_set1_ps(lado + lado), xi);
    vi = cambiar_signo(vi, despues);
    _mm512_store_ps(x, xi);
    _mm512_store_ps(v, vi);
}

class Caja {
    int cuantas_;
    float lado_;
    Rejilla rejilla_;
    Columna<Bloque> p_, otra_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : cuantas_{static_cast<int>(todas.size())}, lado_{lado}, rejilla_(todas.size(), lado),
          p_((todas.size() + 15) / 16), otra_(p_.size()) {
        for (int i = 0; i < cuantas_; ++i) {
            Bloque& b = p_[i / 16];
            b.id[i % 16] = todas[i].id;
            b.x[i % 16] = todas[i].x;
            b.y[i % 16] = todas[i].y;
            b.vx[i % 16] = todas[i].vx;
            b.vy[i % 16] = todas[i].vy;
        }
    }

    void avanzar(int pasos) {
        for (int k = 0; k < pasos; ++k) {
            ordenar();
            for (int c = 0; c < rejilla_.celdas(); ++c) fuerzas(c);
            for (Bloque& b : p_) {
                mover_eje(b.x, b.vx, _mm512_load_ps(b.fx), lado_);
                mover_eje(b.y, b.vy, _mm512_sub_ps(_mm512_load_ps(b.fy), _mm512_set1_ps(GRAVEDAD)), lado_);
            }
        }
    }

    std::vector<Movil> moviles() const {
        std::vector<Movil> todas;
        for (int i = 0; i < cuantas_; ++i) {
            const Bloque& b = p_[i / 16];
            todas.push_back({b.id[i % 16], b.x[i % 16], b.y[i % 16], b.vx[i % 16], b.vy[i % 16]});
        }
        return todas;
    }

private:
    // region: ordenar
    void ordenar() {
        rejilla_.repartir([&](int i) { return rejilla_.celda_de(p_[i / 16].x[i % 16], p_[i / 16].y[i % 16]); });
        for (int i = 0; i < cuantas_; ++i) {
            int sitio = rejilla_.sitio[i], de = i % 16, a = sitio % 16;
            const Bloque& origen = p_[i / 16];
            Bloque& destino = otra_[sitio / 16];
            destino.id[a] = origen.id[de];
            destino.x[a] = origen.x[de];
            destino.y[a] = origen.y[de];
            destino.vx[a] = origen.vx[de];
            destino.vy[a] = origen.vy[de];
        }
        std::swap(p_, otra_);
    }
    // endregion

    // region: fuerzas
    void fuerzas(int c) {
        const __m512 uno = _mm512_set1_ps(1.0f), rigidez = _mm512_set1_ps(RIGIDEZ);
        const __m512i cuenta = _mm512_setr_epi32(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15);
        int desde = rejilla_.inicio[c], hasta = rejilla_.inicio[c + 1];

        for (int primera = desde / 16 * 16; primera < hasta; primera += 16) {
            Bloque& b = p_[primera / 16];
            // De este bloque, los carriles que son de la celda: hasta donde acaba, menos los de antes.
            __mmask16 suyos = static_cast<__mmask16>(primeros(std::min(16, hasta - primera)) &
                                                     ~primeros(std::max(0, desde - primera)));
            __m512i cuales = _mm512_add_epi32(_mm512_set1_epi32(primera), cuenta);
            __m512 xi = _mm512_load_ps(b.x), yi = _mm512_load_ps(b.y);
            __m512 suma_x = _mm512_setzero_ps(), suma_y = _mm512_setzero_ps();

            rejilla_.vecinas(c, [&](int j) {
                __m512 dx = _mm512_sub_ps(xi, _mm512_set1_ps(p_[j / 16].x[j % 16]));
                __m512 dy = _mm512_sub_ps(yi, _mm512_set1_ps(p_[j / 16].y[j % 16]));
                __m512 r2 = _mm512_add_ps(_mm512_mul_ps(dx, dx), _mm512_mul_ps(dy, dy));
                __mmask16 cerca = _mm512_mask_cmp_ps_mask(suyos, r2, uno, _CMP_LT_OQ);
                cerca = _mm512_mask_cmpneq_epi32_mask(cerca, cuales, _mm512_set1_epi32(j));
                __m512 w = _mm512_sub_ps(uno, r2);
                __m512 f = _mm512_mul_ps(_mm512_mul_ps(rigidez, w), w);
                suma_x = _mm512_mask_add_ps(suma_x, cerca, suma_x, _mm512_mul_ps(f, dx));
                suma_y = _mm512_mask_add_ps(suma_y, cerca, suma_y, _mm512_mul_ps(f, dy));
            });
            _mm512_mask_store_ps(b.fx, suyos, suma_x);
            _mm512_mask_store_ps(b.fy, suyos, suma_y);
        }
    }
    // endregion
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
