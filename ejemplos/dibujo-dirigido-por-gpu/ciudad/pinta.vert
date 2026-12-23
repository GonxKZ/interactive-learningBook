#version 460 core
struct Objeto { vec4 pie, talla; };
layout(std430, binding = 0) readonly buffer A { Objeto objetos[]; };
layout(std430, binding = 4) readonly buffer E { uvec2 visibles[]; };
layout(std430, binding = 6) readonly buffer G { float puntos[]; };
layout(std430, binding = 7) readonly buffer H { uint indices[]; };
uniform mat4 camara;
flat out uvec2 quien;

// region: busca
void main() {
    uvec2 v = visibles[gl_BaseInstance + gl_InstanceID];  // objeto y grupo
    uint i = indices[v.y * 384 + gl_VertexID];
    vec3 p = vec3(puntos[3 * i], puntos[3 * i + 1], puntos[3 * i + 2]);
    Objeto o = objetos[v.x];
    gl_Position = camara * vec4(o.pie.xyz + p * o.talla.xyz, 1);
    quien = uvec2(v.x + 1, v.y * 128 + gl_VertexID / 3);
}
// endregion
