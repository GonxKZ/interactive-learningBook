#define CL_TARGET_OPENCL_VERSION 300
#include <CL/cl.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

enum { N = 1 << 20 };

static void bien(cl_int codigo, const char *que) {
    if (codigo != CL_SUCCESS) {
        printf("%s: error %d\n", que, codigo);
        exit(1);
    }
}

static size_t leer(const char *archivo, char *texto, size_t cabe) {
    FILE *f = fopen(archivo, "rb");
    if (f == NULL) exit(1);
    size_t bytes = fread(texto, 1, cabe - 1, f);
    fclose(f);
    texto[bytes] = 0;
    return bytes;
}

static void preguntar(cl_platform_id plataforma, cl_device_id gpu) {
    char texto[200];
    clGetPlatformInfo(plataforma, CL_PLATFORM_VERSION, sizeof texto, texto, NULL);
    printf("plataforma              %s\n", texto);
    clGetDeviceInfo(gpu, CL_DEVICE_NAME, sizeof texto, texto, NULL);
    printf("dispositivo             %s\n", texto);
    clGetDeviceInfo(gpu, CL_DEVICE_VERSION, sizeof texto, texto, NULL);
    printf("versión                 %s\n", texto);
    clGetDeviceInfo(gpu, CL_DEVICE_OPENCL_C_VERSION, sizeof texto, texto, NULL);
    printf("lenguaje de los kernels %s\n", texto);
    clGetDeviceInfo(gpu, CL_DEVICE_IL_VERSION, sizeof texto, texto, NULL);
    printf("intermedios que admite  %s\n", texto[0] ? texto : "ninguno");
}

int main(int cuantos, char **que) {
    // region: elegir
    cl_int error;
    cl_platform_id plataforma;
    cl_device_id gpu;
    bien(clGetPlatformIDs(1, &plataforma, NULL), "plataforma");
    bien(clGetDeviceIDs(plataforma, CL_DEVICE_TYPE_GPU, 1, &gpu, NULL),
         "GPU");
    cl_context contexto =
        clCreateContext(NULL, 1, &gpu, NULL, NULL, &error);
    cl_command_queue cola =
        clCreateCommandQueueWithProperties(contexto, gpu, NULL, &error);
    // endregion
    bien(error, "cola");
    char fuente[4096];
    size_t bytes = leer(cuantos > 2 ? que[2] : "suma.cl", fuente, sizeof fuente);
    if (strcmp(que[1], "preguntar") == 0) {
        preguntar(plataforma, gpu);
        return 0;
    }
    if (strcmp(que[1], "intermedio") == 0) {
        clCreateProgramWithIL(contexto, fuente, bytes, &error);
        printf("clCreateProgramWithIL devuelve %d\n", error);
        return 0;
    }

    // region: compilar
    const char *texto = fuente;
    cl_program programa =
        clCreateProgramWithSource(contexto, 1, &texto, NULL, &error);
    bien(clBuildProgram(programa, 1, &gpu, "", NULL, NULL), "compilar");
    cl_kernel kernel = clCreateKernel(programa, "suma", &error);
    // endregion
    bien(error, "kernel");
    if (strcmp(que[1], "binario") == 0) {
        size_t mide;
        clGetProgramInfo(programa, CL_PROGRAM_BINARY_SIZES, sizeof mide, &mide, NULL);
        unsigned char *binario = calloc(mide + 1, 1);
        clGetProgramInfo(programa, CL_PROGRAM_BINARIES, sizeof binario, &binario, NULL);
        fputs((const char *)binario, stdout);
        return 0;
    }

    static float a[N], b[N], c[N];
    for (int i = 0; i < N; i++) a[i] = i, b[i] = 2 * i;
    cl_uint n = N;
    // region: lanzar
    cl_mem_flags con_datos = CL_MEM_COPY_HOST_PTR;
    cl_mem en_a = clCreateBuffer(contexto, con_datos, sizeof a, a, NULL);
    cl_mem en_b = clCreateBuffer(contexto, con_datos, sizeof b, b, NULL);
    cl_mem en_c = clCreateBuffer(contexto, 0, sizeof c, NULL, NULL);
    clSetKernelArg(kernel, 0, sizeof en_a, &en_a);
    clSetKernelArg(kernel, 1, sizeof en_b, &en_b);
    clSetKernelArg(kernel, 2, sizeof en_c, &en_c);
    clSetKernelArg(kernel, 3, sizeof n, &n);

    size_t hilos = N, por_grupo = 256;
    error = clEnqueueNDRangeKernel(cola, kernel, 1, NULL, &hilos,
                                   &por_grupo, 0, NULL, NULL);
    bien(error, "lanzar");
    error = clEnqueueReadBuffer(cola, en_c, CL_TRUE, 0, sizeof c, c,
                                0, NULL, NULL);
    // endregion
    bien(error, "leer");
    int mal = 0;
    for (int i = 0; i < N; i++) mal += c[i] != a[i] + b[i];
    printf("%d sumas, mal %d\n", N, mal);
    return 0;
}
