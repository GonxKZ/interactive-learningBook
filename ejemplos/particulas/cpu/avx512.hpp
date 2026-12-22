// Dieciséis partículas en cada registro, escritas con intrínsecos de AVX-512. Lo usan P6 y P9.
#pragma once

#include <immintrin.h>

#include "columnas.hpp"
#include "rejilla.hpp"

// Los primeros `cuantos` carriles encendidos, o los dieciséis si hay más.
inline __mmask16 primeros(int cuantos) {
    return cuantos >= 16 ? __mmask16{0xFFFF} : static_cast<__mmask16>((1u << cuantos) - 1u);
}

// region: fuerzas
// Suma las fuerzas de las partículas de la celda c. En un registro caben dieciséis y en una celda hay unas
// cuatro, así que casi siempre basta una vuelta, con doce carriles apagados.
inline void fuerzas_de_celda(const Rejilla& rejilla, int c, const Particulas& p, float* fx, float* fy) {
    const __m512 uno = _mm512_set1_ps(1.0f), rigidez = _mm512_set1_ps(RIGIDEZ);
    const __m512i cuenta = _mm512_setr_epi32(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15);

    for (int i = rejilla.inicio[c]; i < rejilla.inicio[c + 1]; i += 16) {
        __mmask16 usados = primeros(rejilla.inicio[c + 1] - i);
        __m512i cuales = _mm512_add_epi32(_mm512_set1_epi32(i), cuenta);
        __m512 xi = _mm512_maskz_loadu_ps(usados, &p.x[i]);
        __m512 yi = _mm512_maskz_loadu_ps(usados, &p.y[i]);
        __m512 suma_x = _mm512_setzero_ps(), suma_y = _mm512_setzero_ps();

        rejilla.vecinas(c, [&](int j) {
            __m512 dx = _mm512_sub_ps(xi, _mm512_set1_ps(p.x[j]));  // la misma vecina en los 16 carriles
            __m512 dy = _mm512_sub_ps(yi, _mm512_set1_ps(p.y[j]));
            __m512 r2 = _mm512_add_ps(_mm512_mul_ps(dx, dx), _mm512_mul_ps(dy, dy));
            __mmask16 cerca = _mm512_mask_cmp_ps_mask(usados, r2, uno, _CMP_LT_OQ);
            cerca = _mm512_mask_cmpneq_epi32_mask(cerca, cuales, _mm512_set1_epi32(j));  // menos ella misma
            __m512 w = _mm512_sub_ps(uno, r2);
            __m512 f = _mm512_mul_ps(_mm512_mul_ps(rigidez, w), w);
            // En los carriles apagados se queda la suma que había.
            suma_x = _mm512_mask_add_ps(suma_x, cerca, suma_x, _mm512_mul_ps(f, dx));
            suma_y = _mm512_mask_add_ps(suma_y, cerca, suma_y, _mm512_mul_ps(f, dy));
        });
        _mm512_mask_storeu_ps(fx + i, usados, suma_x);
        _mm512_mask_storeu_ps(fy + i, usados, suma_y);
    }
}
// endregion

inline __m512 cambiar_signo(__m512 a, __mmask16 donde) {
    const __m512i bit_de_signo = _mm512_set1_epi32(static_cast<int>(0x80000000u));
    __m512i bits = _mm512_castps_si512(a);
    return _mm512_castsi512_ps(_mm512_mask_xor_epi32(bits, donde, bits, bit_de_signo));
}

// region: mover
// Un eje de las dieciséis partículas que empiezan en x y v.
inline void mover_eje(float* x, float* v, __m512 aceleracion, float lado, __mmask16 usados) {
    const __m512 dt = _mm512_set1_ps(DT);
    __m512 vi = _mm512_add_ps(_mm512_maskz_loadu_ps(usados, v), _mm512_mul_ps(aceleracion, dt));
    __m512 xi = _mm512_add_ps(_mm512_maskz_loadu_ps(usados, x), _mm512_mul_ps(vi, dt));

    __mmask16 antes = _mm512_cmp_ps_mask(xi, _mm512_setzero_ps(), _CMP_LT_OQ);
    xi = cambiar_signo(xi, antes);
    vi = cambiar_signo(vi, antes);
    __mmask16 despues = _mm512_cmp_ps_mask(xi, _mm512_set1_ps(lado), _CMP_GT_OQ);
    xi = _mm512_mask_sub_ps(xi, despues, _mm512_set1_ps(lado + lado), xi);
    vi = cambiar_signo(vi, despues);

    _mm512_mask_storeu_ps(x, usados, xi);
    _mm512_mask_storeu_ps(v, usados, vi);
}

inline void mover_partes(Particulas& p, int desde, int hasta, const float* fx, const float* fy, float lado) {
    for (int i = desde; i < hasta; i += 16) {
        __mmask16 usados = primeros(hasta - i);
        __m512 ax = _mm512_maskz_loadu_ps(usados, fx + i);
        __m512 ay = _mm512_sub_ps(_mm512_maskz_loadu_ps(usados, fy + i), _mm512_set1_ps(GRAVEDAD));
        mover_eje(&p.x[i], &p.vx[i], ax, lado, usados);
        mover_eje(&p.y[i], &p.vy[i], ay, lado, usados);
    }
}
// endregion
