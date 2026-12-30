#pragma once
enum class Formato { TF32, BF16, FP16, FP16_16, FP8, FP8_16, INT8 };

// region: instrucciones
#define MMA(forma, C) \
    asm volatile("mma.sync.aligned." forma " {%0,%1,%2,%3}, {%4,%5,%6,%7}, {%8,%9}, {%0,%1,%2,%3};" \
                 : C(d[0]), C(d[1]), C(d[2]), C(d[3]) \
                 : "r"(a[0]), "r"(a[1]), "r"(a[2]), "r"(a[3]), "r"(b[0]), "r"(b[1]))
#define MMA_16(forma) \
    asm volatile("mma.sync.aligned." forma " {%0,%1}, {%2,%3,%4,%5}, {%6,%7}, {%0,%1};" \
                 : "+r"(d[0]), "+r"(d[1]) \
                 : "r"(a[0]), "r"(a[1]), "r"(a[2]), "r"(a[3]), "r"(b[0]), "r"(b[1]))

template <Formato F, typename T>
__device__ void mma(T *d, const unsigned *a, const unsigned *b) {
    if constexpr (F == Formato::TF32) MMA("m16n8k8.row.col.f32.tf32.tf32.f32", "+f");
    if constexpr (F == Formato::BF16) MMA("m16n8k16.row.col.f32.bf16.bf16.f32", "+f");
    if constexpr (F == Formato::FP16) MMA("m16n8k16.row.col.f32.f16.f16.f32", "+f");
    if constexpr (F == Formato::FP16_16) MMA_16("m16n8k16.row.col.f16.f16.f16.f16");
    if constexpr (F == Formato::FP8) MMA("m16n8k32.row.col.f32.e4m3.e4m3.f32", "+f");
    if constexpr (F == Formato::FP8_16) MMA_16("m16n8k32.row.col.f16.e4m3.e4m3.f16");
    if constexpr (F == Formato::INT8) MMA("m16n8k32.row.col.s32.s8.s8.s32", "+r");
}
// endregion

constexpr int productos(Formato f) {
    if (f == Formato::TF32) return 16 * 8 * 8;
    if (f == Formato::BF16 || f == Formato::FP16 || f == Formato::FP16_16) return 16 * 8 * 16;
    return 16 * 8 * 32;
}
