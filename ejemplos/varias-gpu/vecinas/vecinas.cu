#include <cstdio>

int main() {
    // region: preguntar
    int cuantas;
    cudaGetDeviceCount(&cuantas);
    for (int mia = 0; mia < cuantas; mia++) {
        cudaDeviceProp p;
        cudaGetDeviceProperties(&p, mia);
        std::printf("GPU %d, %s\n", mia, p.name);
        for (int otra = 0; otra < cuantas; otra++) {
            if (otra == mia) continue;
            int puede;
            cudaDeviceCanAccessPeer(&puede, mia, otra);
            std::printf("  %s la memoria de la %d\n",
                        puede ? "lee" : "no lee", otra);
        }
    }
    // endregion
    std::printf("hay %d\n", cuantas);
}
