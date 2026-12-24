// Lo que añaden las copias, con un millón de partículas.
#include "reloj.cuh"

constexpr int PASOS = 50;

template <class Paso>
static float mejor(Caja &caja, Paso paso) {
    Marca antes, despues;
    float ms = 1e9f;
    for (int vez = 0; vez < 5; ++vez) {
        antes.poner(caja.cola);
        for (int k = 0; k < PASOS; ++k) paso();
        despues.poner(caja.cola);
        ms = std::min(ms, entre(antes, despues) / PASOS);
    }
    return ms;
}

int main() {
    std::vector<Movil> todas = partida(1 << 20);
    Caja caja(todas);
    bien(cudaStreamCreate(&caja.cola));
    calentar(caja);
    cudaStream_t copias;
    bien(cudaStreamCreate(&copias));
    std::size_t bytes = caja.n * sizeof(float);
    float *x, *y;
    bien(cudaMallocHost(&x, bytes));
    bien(cudaMallocHost(&y, bytes));
    auto bajar = [&](cudaStream_t cola) {
        bien(cudaMemcpyAsync(x, caja.p.x, bytes, cudaMemcpyDeviceToHost, cola));
        bien(cudaMemcpyAsync(y, caja.p.y, bytes, cudaMemcpyDeviceToHost, cola));
    };

    float solo = mejor(caja, [&] { caja.un_paso(); });
    float despues = mejor(caja, [&] {
        caja.un_paso();
        bajar(caja.cola);
    });

    cudaEvent_t movidas, copiadas;
    bien(cudaEventCreate(&movidas));
    bien(cudaEventCreate(&copiadas));
    float a_la_vez = mejor(caja, [&] {
        // region: a-la-vez
        // p no cambia hasta sumar_y_mover. Entretanto se puede copiar.
        cudaEventRecord(movidas, caja.cola);
        cudaStreamWaitEvent(copias, movidas);
        bajar(copias);
        cudaEventRecord(copiadas, copias);

        caja.ordenar_las_particulas();
        cudaStreamWaitEvent(caja.cola, copiadas);
        caja.sumar();
        // endregion
    });

    // Las cinco columnas, en una dirección y en la otra.
    auto entera = [&](bool subir) {
        Marca antes, tras;
        float ms = 1e9f;
        for (int vez = 0; vez < 10; ++vez) {
            antes.poner();
            for (void *campo : std::initializer_list<void *>{caja.p.id, caja.p.x, caja.p.y, caja.p.vx, caja.p.vy})
                bien(subir ? cudaMemcpyAsync(campo, x, bytes, cudaMemcpyHostToDevice)
                           : cudaMemcpyAsync(x, campo, bytes, cudaMemcpyDeviceToHost));
            tras.poner();
            ms = std::min(ms, entre(antes, tras));
        }
        return ms;
    };
    float vuelta = entera(false), ida = entera(true);

    std::printf("un paso, sin copiar nada                   %5.2f ms\n", solo);
    std::printf("bajando x e y después de cada paso         %5.2f ms\n", despues);
    std::printf("bajándolas mientras se ordena el siguiente %5.2f ms\n\n", a_la_vez);
    std::printf("subir la caja entera, una vez              %5.2f ms\n", ida);
    std::printf("y bajarla                                  %5.2f ms\n", vuelta);
}
