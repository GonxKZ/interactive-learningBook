enable subgroups;
enable subgroup_size_control;

@group(0) @binding(0) var<storage, read> datos: array<u32>;
@group(0) @binding(1) var<storage, read_write> total: atomic<u32>;

// region: pedidos
@compute @workgroup_size(256) @subgroup_size(32)
fn pedidos(@builtin(global_invocation_id) yo: vec3u,
           @builtin(subgroup_invocation_id) carril: u32) {
    var mia = datos[yo.x];
    for (var d = 16u; d > 0u; d /= 2u) {
        mia += subgroupShuffleXor(mia, d);
    }
    if (carril == 0u) { atomicAdd(&total, mia); }
}
// endregion
