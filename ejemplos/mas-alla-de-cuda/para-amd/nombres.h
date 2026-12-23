// Los nombres de CUDA que usa suma.cu, para compilarla solo con clang. En un programa de
// verdad los trae cuda_runtime.h en una GPU de NVIDIA, y hip_runtime.h en una de AMD.
#pragma once
#define __global__ __attribute__((global))
#define __device__ __attribute__((device))

struct Indice {
    unsigned x;
};
// region: nombres
#ifdef __HIP__
#define threadIdx (Indice{unsigned(__builtin_amdgcn_workitem_id_x())})
#define blockIdx (Indice{unsigned(__builtin_amdgcn_workgroup_id_x())})
#define blockDim (Indice{unsigned(__builtin_amdgcn_workgroup_size_x())})
#else
#define threadIdx (Indice{unsigned(__nvvm_read_ptx_sreg_tid_x())})
#define blockIdx (Indice{unsigned(__nvvm_read_ptx_sreg_ctaid_x())})
#define blockDim (Indice{unsigned(__nvvm_read_ptx_sreg_ntid_x())})
#endif
// endregion
