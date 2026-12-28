// Los mismos caminos en un solo programa o repartidos por colas.
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <vector>

#define A __host__ __device__ inline

struct Vec { float x, y, z; };
A Vec operator+(Vec a, Vec b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
A Vec operator-(Vec a, Vec b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
A Vec operator*(Vec a, Vec b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
A Vec operator*(Vec a, float k) { return {a.x * k, a.y * k, a.z * k}; }
A float punto(Vec a, Vec b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
A Vec unidad(Vec a) { return a * (1 / sqrtf(punto(a, a))); }

A float dado(std::uint64_t& estado) {
    const std::uint64_t x = estado;
    estado = x * 6364136223846793005U + 1442695040888963407U;
    const std::uint32_t mezcla = static_cast<std::uint32_t>(((x >> 18) ^ x) >> 27);
    const int giro = static_cast<int>(x >> 59);
    return static_cast<float>(((mezcla >> giro) | (mezcla << ((-giro) & 31))) >> 8) * 0x1p-24F;
}
A Vec en_la_esfera(std::uint64_t& azar) {
    const float z = 1 - 2 * dado(azar);
    const float r = sqrtf(fmaxf(0, 1 - z * z));
    const float giro = 6.2831853F * dado(azar);
    return {r * cosf(giro), r * sinf(giro), z};
}

constexpr int materiales = 8;
constexpr int bolas = 48;
struct Bola { Vec centro; float radio; int material; };
struct Escena { Bola bola[bolas]; };

struct Camino {
    Vec origen, direccion;
    Vec queda;
    float luz;
    std::uint64_t azar;
};
struct Golpe { Vec sitio, normal; int material; };

// El cuarto mide 8 por 4 por 8, y cada pared es de un material.
A bool busca(const Escena& e, const Camino& c, Golpe& g) {
    float t = 1e30F;
    const Vec o = c.origen, d = c.direccion;
    const auto pared = [&](float donde, float o1, float d1, Vec n, int material) {
        const float s = (donde - o1) / d1;
        if (d1 != 0 && s > 0.001F && s < t) { t = s; g.normal = n; g.material = material; }
    };
    pared(d.x > 0 ? 4 : -4, o.x, d.x, {d.x > 0 ? -1.F : 1.F, 0, 0}, d.x > 0 ? 0 : 1);
    pared(d.y > 0 ? 4 : 0, o.y, d.y, {0, d.y > 0 ? -1.F : 1.F, 0}, d.y > 0 ? 2 : 3);
    pared(d.z > 0 ? 4 : -4, o.z, d.z, {0, 0, d.z > 0 ? -1.F : 1.F}, d.z > 0 ? 4 : 5);
    for (int i = 0; i < bolas; ++i) {
        const Bola& b = e.bola[i];
        const Vec v = b.centro - o;
        const float mitad = punto(v, d);
        const float dentro = mitad * mitad - punto(v, v) + b.radio * b.radio;
        if (dentro < 0) continue;
        const float s = mitad - sqrtf(dentro);
        if (s > 0.001F && s < t) {
            t = s;
            g.normal = (o + d * s - b.centro) * (1 / b.radio);
            g.material = b.material;
        }
    }
    g.sitio = o + d * t;
    return true;
}

// Ruido con varias capas. Cuantas más capas, más caro es el material.
A float ruido(Vec p) {
    const auto mezcla = [](int x, int y, int z) {
        std::uint32_t h = static_cast<std::uint32_t>(x) * 374761393U + static_cast<std::uint32_t>(y) * 668265263U +
                          static_cast<std::uint32_t>(z) * 2147483647U;
        h = (h ^ (h >> 13)) * 1274126177U;
        return static_cast<float>((h ^ (h >> 16)) & 0xFFFFFF) * 0x1p-24F;
    };
    const float fx = floorf(p.x), fy = floorf(p.y), fz = floorf(p.z);
    const int x = static_cast<int>(fx), y = static_cast<int>(fy), z = static_cast<int>(fz);
    const float u = p.x - fx, v = p.y - fy, w = p.z - fz;
    float suma = 0;
    for (int i = 0; i < 8; ++i)
        suma += mezcla(x + (i & 1), y + ((i >> 1) & 1), z + ((i >> 2) & 1)) * ((i & 1) ? u : 1 - u) *
                ((i & 2) ? v : 1 - v) * ((i & 4) ? w : 1 - w);
    return suma;
}
A float capas(Vec p, int cuantas) {
    float suma = 0, peso = 0.5F;
    for (int i = 0; i < cuantas; ++i) {
        suma += ruido(p) * peso;
        p = p * 2.03F;
        peso *= 0.5F;
    }
    return suma;
}

// region: material
// Cada material es un trozo de programa distinto. Todos acaban igual,
// con un color y una dirección.
template <int cual>
A bool sombrea(Camino& c, const Golpe& g, int n) {
    const Vec p = g.sitio * (1.0F + cual);
    float v = 0.5F;
    if constexpr (cual % 4 == 0) v = capas(p, n);
    if constexpr (cual % 4 == 1)
        v = 0.5F + sinf(p.x + 4 * capas(p, n)) / 2;
    if constexpr (cual % 4 == 2) v = fabsf(2 * capas(p + g.normal, n) - 1);
    if constexpr (cual % 4 == 3) v = capas(p * capas(p, n / 2), n / 2);
    // endregion
    const Vec color = {0.55F + 0.4F * v, 0.5F + 0.4F * v, 0.75F - 0.3F * v};
    // La lámpara es un cuadrado del techo.
    if (cual == 2 && fabsf(g.sitio.x) < 1 && fabsf(g.sitio.z) < 1)
        c.luz += 4 * (c.queda.x + c.queda.y + c.queda.z) / 3;
    c.queda = c.queda * color;
    const float sigue = fminf(0.95F, fmaxf(c.queda.x, fmaxf(c.queda.y, c.queda.z)));
    if (dado(c.azar) >= sigue) return false;
    c.queda = c.queda * (1 / sigue);
    const Vec espejo = c.direccion - g.normal * (2 * punto(c.direccion, g.normal));
    const Vec al_azar = en_la_esfera(c.azar);
    c.direccion = unidad(cual >= 6 ? espejo + al_azar * 0.1F : g.normal + al_azar);
    c.origen = g.sitio;
    return punto(c.direccion, g.normal) > 0;
}

A Camino empieza(int i) {
    Camino c;
    c.azar = static_cast<std::uint64_t>(i) * 2 + 1;
    dado(c.azar);
    dado(c.azar);
    c.origen = {0, 1.9F, 3.8F};
    const int x = i % 1024, y = i / 1024 % 1024;
    c.direccion = unidad(Vec{(static_cast<float>(x) + dado(c.azar)) / 512 - 1,
                             1 - (static_cast<float>(y) + dado(c.azar)) / 512, -1});
    c.queda = {1, 1, 1};
    c.luz = 0;
    return c;
}

// region: uno
__global__ void todo_en_uno(const Escena* e, int primero, int ruido,
                            float* salida) {
    const int i = primero + threadIdx.x + blockIdx.x * blockDim.x;
    Camino c = empieza(i);
    Golpe g;
    bool sigue = true;
    while (sigue) {
        busca(*e, c, g);
        switch (g.material) {
            case 0: sigue = sombrea<0>(c, g, ruido); break;
            case 1: sigue = sombrea<1>(c, g, ruido); break;
            case 2: sigue = sombrea<2>(c, g, ruido); break;
            case 3: sigue = sombrea<3>(c, g, ruido); break;
            case 4: sigue = sombrea<4>(c, g, ruido); break;
            case 5: sigue = sombrea<5>(c, g, ruido); break;
            case 6: sigue = sombrea<6>(c, g, ruido); break;
            default: sigue = sombrea<7>(c, g, ruido); break;
        }
    }
    salida[i] = c.luz;
}
// endregion

// Lo mismo, contando cuántos hilos de cada 32 entran juntos en cada material.
__global__ void cuenta_hilos(const Escena* e, int cuantos, int ruido, unsigned long long* pasos,
                             unsigned long long* hilos) {
    const int i = threadIdx.x + blockIdx.x * blockDim.x;
    if (i >= cuantos) return;
    Camino c = empieza(i);
    Golpe g;
    bool sigue = true;
    while (sigue) {
        busca(*e, c, g);
        const auto apunta = [&] {
            const unsigned juntos = __activemask();
            if (__ffs(juntos) - 1 == static_cast<int>(threadIdx.x % 32)) {
                atomicAdd(pasos, 1ULL);
                atomicAdd(hilos, static_cast<unsigned long long>(__popc(juntos)));
            }
        };
        switch (g.material) {
            case 0: apunta(); sigue = sombrea<0>(c, g, ruido); break;
            case 1: apunta(); sigue = sombrea<1>(c, g, ruido); break;
            case 2: apunta(); sigue = sombrea<2>(c, g, ruido); break;
            case 3: apunta(); sigue = sombrea<3>(c, g, ruido); break;
            case 4: apunta(); sigue = sombrea<4>(c, g, ruido); break;
            case 5: apunta(); sigue = sombrea<5>(c, g, ruido); break;
            case 6: apunta(); sigue = sombrea<6>(c, g, ruido); break;
            default: apunta(); sigue = sombrea<7>(c, g, ruido); break;
        }
    }
}

// Los caminos esperan en la memoria de la tarjeta, cada dato en su array.
struct Cuentas {
    int largo[materiales];  // cuántos hay en la cola de cada material
    int vivos;              // cuántos caminos están a medias
    int acaban;             // cuántos han terminado en esta oleada
    int nacidos;            // cuántos caminos han empezado ya
};

struct Memoria {
    Vec *origen, *direccion, *queda, *sitio, *normal;
    float* luz;
    std::uint64_t* azar;
    int* cual;  // el número del camino, o -1 si en ese sitio no hay ninguno
};
__device__ Camino lee(const Memoria& m, int i) {
    return {m.origen[i], m.direccion[i], m.queda[i], m.luz[i], m.azar[i]};
}

// Donde ha acabado un camino empieza otro, para que la tarjeta siga llena.
__global__ void nacen(Memoria m, const int* libres, const Cuentas* t, int total) {
    const int n = threadIdx.x + blockIdx.x * blockDim.x;
    if (n >= min(t->acaban, total - t->nacidos)) return;
    const int i = libres[n];
    const Camino c = empieza(t->nacidos + n);
    m.origen[i] = c.origen; m.direccion[i] = c.direccion; m.queda[i] = c.queda;
    m.luz[i] = c.luz; m.azar[i] = c.azar; m.cual[i] = t->nacidos + n;
}

// Un solo hilo pasa la cuenta de una oleada a la siguiente.
__global__ void pasa_cuentas(Cuentas* t, int total) {
    const int nuevos = min(t->acaban, total - t->nacidos);
    t->vivos += nuevos - t->acaban;
    t->nacidos += nuevos;
    t->acaban = 0;
    for (int& largo : t->largo) largo = 0;
}

// region: hueco
// Los que van juntos y apuntan en la misma cola piden sitio de una vez.
__device__ int hueco(int* contador) {
    const auto cual = reinterpret_cast<unsigned long long>(contador);
    const unsigned juntos = __match_any_sync(__activemask(), cual);
    const int delante = __popc(juntos & ((1U << (threadIdx.x % 32)) - 1));
    int primero = 0;
    if (delante == 0) primero = atomicAdd(contador, __popc(juntos));
    primero = __shfl_sync(juntos, primero, __ffs(juntos) - 1);
    return primero + delante;
}
// endregion

// region: colas
// Busca dónde da cada rayo y lo apunta en la cola de su material.
__global__ void busca_todos(const Escena* e, Memoria m, int* colas,
                            Cuentas* t, int capacidad) {
    const int i = threadIdx.x + blockIdx.x * blockDim.x;
    if (m.cual[i] < 0) return;
    Camino c;
    c.origen = m.origen[i];
    c.direccion = m.direccion[i];
    Golpe g;
    busca(*e, c, g);
    m.sitio[i] = g.sitio;
    m.normal[i] = g.normal;
    colas[g.material * capacidad + hueco(&t->largo[g.material])] = i;
}

// Un programa por material, y solo entran los suyos.
template <int cual>
__global__ void sombrea_cola(Memoria m, const int* cola, Cuentas* t,
                             int ruido, int* libres, float* salida) {
    const int n = threadIdx.x + blockIdx.x * blockDim.x;
    if (n >= t->largo[cual]) return;
    const int i = cola[n];
    Camino c = lee(m, i);
    const Golpe g = {m.sitio[i], m.normal[i], cual};
    const bool sigue = sombrea<cual>(c, g, ruido);
    if (!sigue) {
        salida[m.cual[i]] = c.luz;
        m.cual[i] = -1;
        libres[hueco(&t->acaban)] = i;
        return;
    }
    m.luz[i] = c.luz;
    m.origen[i] = c.origen;
    m.direccion[i] = c.direccion;
    m.queda[i] = c.queda;
    m.azar[i] = c.azar;
}
// endregion

template <typename T>
T* pide(std::size_t cuantos) {
    T* p = nullptr;
    if (cudaMalloc(&p, cuantos * sizeof(T)) != cudaSuccess) std::abort();
    return p;
}

template <int cual>
void lanza(Memoria m, const int* colas, Cuentas* t, int capacidad, int ruido, int* libres,
           float* salida) {
    if constexpr (cual < materiales) {
        sombrea_cola<cual><<<capacidad / 128, 128>>>(
            m, colas + cual * capacidad, t, ruido, libres, salida);
        lanza<cual + 1>(m, colas, t, capacidad, ruido, libres, salida);
    }
}

int main() {
    Escena e;
    std::uint64_t azar = 12345;
    for (Bola& b : e.bola) {
        b.radio = 0.25F + 0.3F * dado(azar);
        b.centro = {-3.4F + 6.8F * dado(azar), b.radio + 2.6F * dado(azar), -3.4F + 5.5F * dado(azar)};
        b.material = static_cast<int>(dado(azar) * materiales);
    }
    auto* en_la_tarjeta = pide<Escena>(1);
    cudaMemcpy(en_la_tarjeta, &e, sizeof e, cudaMemcpyHostToDevice);
    const int n = 1 << 20, tandas = 16, total = n * tandas;
    const Memoria m = {pide<Vec>(n), pide<Vec>(n), pide<Vec>(n), pide<Vec>(n), pide<Vec>(n), pide<float>(n), pide<std::uint64_t>(n), pide<int>(n)};
    int* colas = pide<int>(static_cast<std::size_t>(n) * materiales);
    auto* cuentas = pide<Cuentas>(1);
    int* libres = pide<int>(n);
    std::vector<int> al_principio(n);
    std::iota(al_principio.begin(), al_principio.end(), 0);
    float* salida = pide<float>(total);
    auto* contador = pide<unsigned long long>(2);

    std::printf("dieciséis millones de caminos, un millón a la vez, %zu bytes por camino\n\n",
                5 * sizeof(Vec) + sizeof(float) + sizeof(std::uint64_t) + sizeof(int));
    std::printf("                       millones de caminos por segundo\n");
    std::printf("capas de ruido   de cada 32   en un programa   por colas   oleadas   luz distinta\n");
    using reloj = std::chrono::steady_clock;
    const auto segundos = [](auto a) { return std::chrono::duration<double>(reloj::now() - a).count(); };
    for (int ruido : {0, 4, 16, 64}) {
        double mejor_uno = 1e30, mejor_colas = 1e30;
        int oleadas = 0;
        std::vector<float> a(total), b(total);
        cudaMemset(contador, 0, 16);
        cuenta_hilos<<<n / 128, 128>>>(en_la_tarjeta, n, ruido, contador, contador + 1);
        unsigned long long c[2];
        cudaMemcpy(c, contador, 16, cudaMemcpyDeviceToHost);
        for (const auto empieza_ = reloj::now(); segundos(empieza_) < 3;) {
            cudaDeviceSynchronize();
            const auto t = reloj::now();
            for (int i = 0; i < tandas; ++i)
                todo_en_uno<<<n / 128, 128>>>(en_la_tarjeta, i * n, ruido, salida);
            cudaDeviceSynchronize();
            mejor_uno = std::min(mejor_uno, segundos(t));
        }
        cudaMemcpy(a.data(), salida, total * sizeof(float), cudaMemcpyDeviceToHost);
        for (const auto empieza_ = reloj::now(); segundos(empieza_) < 3;) {
            cudaDeviceSynchronize();
            oleadas = 0;
            const auto t = reloj::now();
            Cuentas al_empezar = {};
            al_empezar.acaban = al_empezar.vivos = n;
            cudaMemcpy(cuentas, &al_empezar, sizeof al_empezar, cudaMemcpyHostToDevice);
            cudaMemcpy(libres, al_principio.data(), n * sizeof(int), cudaMemcpyHostToDevice);
            nacen<<<n / 128, 128>>>(m, libres, cuentas, total);
            pasa_cuentas<<<1, 1>>>(cuentas, total);
            // region: oleadas
            for (int vivos = n; vivos > 0; ++oleadas) {
                busca_todos<<<n / 128, 128>>>(
                    en_la_tarjeta, m, colas, cuentas, n);
                lanza<0>(m, colas, cuentas, n, ruido, libres, salida);
                nacen<<<n / 128, 128>>>(m, libres, cuentas, total);
                pasa_cuentas<<<1, 1>>>(cuentas, total);
                // Preguntar cuántos quedan obliga a parar. Se hace poco.
                if (oleadas % 8 == 7)
                    cudaMemcpy(&vivos, &cuentas->vivos, sizeof vivos,
                               cudaMemcpyDeviceToHost);
            }
            // endregion
            cudaDeviceSynchronize();
            mejor_colas = std::min(mejor_colas, segundos(t));
        }
        cudaMemcpy(b.data(), salida, total * sizeof(float), cudaMemcpyDeviceToHost);
        int distintos = 0;
        for (int i = 0; i < total; ++i) distintos += a[static_cast<std::size_t>(i)] != b[static_cast<std::size_t>(i)];
        std::printf("%8d            %5.1f         %7.0f       %7.0f     %5d       %6d\n", ruido,
                    static_cast<double>(c[1]) / static_cast<double>(c[0]), total / mejor_uno / 1e6, total / mejor_colas / 1e6, oleadas, distintos);
    }
}
