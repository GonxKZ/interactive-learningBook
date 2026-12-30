#include <jni.h>
#include <stdio.h>
#include <unistd.h>

// region: mira
JNIEXPORT void JNICALL Java_Prestar_mira(JNIEnv *env, jclass clase, jintArray datos) {
    (void)clase;
    jboolean copia;
    jint *aparte = (*env)->GetIntArrayElements(env, datos, &copia);
    printf("GetIntArrayElements:       %s\n", copia ? "una copia" : "el array de verdad");
    (*env)->ReleaseIntArrayElements(env, datos, aparte, 0);

    jint *dentro = (*env)->GetPrimitiveArrayCritical(env, datos, &copia);
    printf("GetPrimitiveArrayCritical: %s\n", copia ? "una copia" : "el array de verdad");
    (*env)->ReleasePrimitiveArrayCritical(env, datos, dentro, 0);
}
// endregion

// region: retiene
JNIEXPORT void JNICALL Java_Prestar_retiene(JNIEnv *env, jclass clase, jintArray datos, jint milisegundos) {
    (void)clase;
    void *dentro = (*env)->GetPrimitiveArrayCritical(env, datos, NULL);
    puts("C tiene la dirección del array");
    fflush(stdout);
    usleep(1000 * milisegundos);
    puts("C la suelta");
    fflush(stdout);
    (*env)->ReleasePrimitiveArrayCritical(env, datos, dentro, 0);
}
// endregion
