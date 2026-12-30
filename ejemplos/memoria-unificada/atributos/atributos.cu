#include <cstdio>

int main() {
    // region: preguntar
    int concurrente, toda, por_hardware;
    cudaDeviceGetAttribute(&concurrente, cudaDevAttrConcurrentManagedAccess, 0);
    cudaDeviceGetAttribute(&toda, cudaDevAttrPageableMemoryAccess, 0);
    cudaDeviceGetAttribute(&por_hardware, cudaDevAttrPageableMemoryAccessUsesHostPageTables, 0);
    // endregion
    std::printf("la GPU falla en una página y la trae      %d\n", concurrente);
    std::printf("también con memoria de malloc             %d\n", toda);
    std::printf("usa las tablas de páginas de la CPU       %d\n", por_hardware);
    std::printf("%s\n", !concurrente ? "limitada" : !toda ? "completa, solo con la gestionada"
                      : por_hardware ? "completa, coherente por hardware" : "completa, coherente por software");
}
