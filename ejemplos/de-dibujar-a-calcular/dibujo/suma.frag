#version 300 es
precision highp float;
uniform highp sampler2D a, b;
out float color;

void main() {
    ivec2 punto = ivec2(gl_FragCoord.xy);
    color = texelFetch(a, punto, 0).r + texelFetch(b, punto, 0).r;
}
