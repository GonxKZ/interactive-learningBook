enable subgroups;

@group(0) @binding(0) var<storage, read> datos: array<u32>;
@group(0) @binding(1) var<storage, read_write> total: atomic<u32>;

// region: con-32
@compute @workgroup_size(256)
fn con_32(@builtin(global_invocation_id) yo: vec3u,
          @builtin(subgroup_invocation_id) carril: u32) {
    var mia = datos[yo.x];
    for (var d = 16u; d > 0u; d /= 2u) {
        mia += subgroupShuffleXor(mia, d);
    }
    if (carril == 0u) { atomicAdd(&total, mia); }
}
// endregion

// region: con-los-que-haya
@compute @workgroup_size(256)
fn con_los_que_haya(@builtin(global_invocation_id) yo: vec3u,
                    @builtin(subgroup_invocation_id) carril: u32,
                    @builtin(subgroup_size) cuantos: u32) {
    var mia = datos[yo.x];
    for (var d = cuantos / 2u; d > 0u; d /= 2u) {
        mia += subgroupShuffleXor(mia, d);
    }
    if (carril == 0u) { atomicAdd(&total, mia); }
}
// endregion

// region: hecha
@compute @workgroup_size(256)
fn hecha(@builtin(global_invocation_id) yo: vec3u) {
    let suma = subgroupAdd(datos[yo.x]);
    if (subgroupElect()) { atomicAdd(&total, suma); }
}
// endregion

// region: por-grupos
var<workgroup> hoja: array<u32, 256>;

@compute @workgroup_size(256)
fn por_grupos(@builtin(global_invocation_id) yo: vec3u,
              @builtin(local_invocation_index) i: u32) {
    hoja[i] = datos[yo.x];
    for (var d = 128u; d > 0u; d /= 2u) {
        workgroupBarrier();
        if (i < d) { hoja[i] += hoja[i + d]; }
    }
    if (i == 0u) { atomicAdd(&total, hoja[0]); }
}
// endregion

@compute @workgroup_size(256)
fn contar(@builtin(global_invocation_id) yo: vec3u,
          @builtin(subgroup_size) cuantos: u32) {
    // datos[] solo está aquí para que todas las funciones reciban lo mismo.
    atomicMax(&total, cuantos * min(datos[yo.x], 1u));
}
