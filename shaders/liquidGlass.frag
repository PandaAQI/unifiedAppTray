#version 450

// Liquid-glass highlight and rim layer drawn over the capsule's translucent
// fill. It never samples the compositor backdrop; the blurred wallpaper comes
// from DMS's registered blur region, while this layer adds the fluid gloss,
// moving sheen, beveled glass edge and wallpaper-palette refraction tint.

layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float widthPx;
    float heightPx;
    float phase;
    float blurMix;
    float glossOnly;
    vec4 rimColor;
    vec4 shadeColor;
    vec4 accentColor;
    vec4 secondaryColor;
    vec4 tertiaryColor;
    float cornerRadius;
} ubuf;

void blend(inout vec3 rgb, inout float alpha, vec3 color, float amount) {
    float a = clamp(amount, 0.0, 1.0);
    rgb += color * a * (1.0 - alpha);
    alpha += a * (1.0 - alpha);
}

void main() {
    vec2 size = vec2(ubuf.widthPx, ubuf.heightPx);
    if (size.x <= 0.0 || size.y <= 0.0) {
        fragColor = vec4(0.0);
        return;
    }

    vec2 uv = qt_TexCoord0;
    vec2 px = uv * size;
    vec2 p = px - size * 0.5;
    float radius = clamp(ubuf.cornerRadius, 0.0, min(size.x, size.y) * 0.5);
    vec2 q = abs(p) - (size * 0.5 - vec2(radius));
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float inside = 1.0 - smoothstep(-1.3, 0.4, dist);
    if (inside <= 0.001) {
        fragColor = vec4(0.0);
        return;
    }

    float depth = max(0.0, -dist);
    float rim = exp(-depth * 0.95);
    float rimHot = exp(-depth * 2.4);
    float glow = exp(-depth * 0.32);
    float topness = smoothstep(0.58, 0.0, uv.y);
    float bottomness = smoothstep(0.42, 1.0, uv.y);
    float sideGlint = smoothstep(0.15, 0.0, abs(uv.y - 0.35));
    float t = ubuf.phase * 6.28318530718;
    float rise = mix(0.88, 1.0, ubuf.blurMix);

    // Slow wobbling highlights read as liquid curvature.
    float wobble = 0.055 * sin(uv.x * 11.0 + t) + 0.025 * sin(uv.x * 23.0 - t * 1.6 + 1.1);
    float glossLine = exp(-pow((uv.y - (0.18 + wobble)) / 0.14, 2.0));
    float lowerGlowLine = exp(-pow((uv.y - (0.82 + wobble * 1.4)) / 0.18, 2.0));
    float glint = 0.70 + 0.30 * sin(uv.x * 14.0 + t * 1.25 + uv.y * 6.0);

    // A soft diagonal sheen travels once per phase cycle.
    float sweepPos = fract(ubuf.phase + 0.12);
    float sweepCoord = uv.x * 0.82 + uv.y * 0.42;
    float sweepD = fract(sweepCoord - sweepPos + 0.5) - 0.5;
    float sweep = exp(-sweepD * sweepD * 90.0);

    // Fluid bands hugging the rim.
    float fluid = 0.5 + 0.5 * sin(uv.x * 9.0 + uv.y * 12.0 - t * 1.6);
    float caustic = exp(-pow((depth - size.y * 0.20) / (size.y * 0.22), 2.0)) * fluid;

    vec3 rimTint = ubuf.rimColor.rgb;
    vec3 accentTint = ubuf.accentColor.rgb;
    vec3 secondaryTint = ubuf.secondaryColor.rgb;
    vec3 tertiaryTint = ubuf.tertiaryColor.rgb;
    vec3 shadeTint = ubuf.shadeColor.rgb;

    // Wallpaper-palette refraction: the matugen primary/secondary/tertiary
    // hues drift across the capsule with the liquid flow so highlights pick up
    // the current wallpaper's colours instead of one fixed theme accent.
    float driftA = 0.5 + 0.5 * sin(uv.x * 6.5 + uv.y * 4.0 + t * 0.75);
    float driftB = 0.5 + 0.5 * cos(uv.x * 4.5 - uv.y * 8.0 - t * 0.55 + 0.7);
    vec3 coolTint = mix(secondaryTint, tertiaryTint, driftA);
    vec3 prismTint = mix(accentTint, coolTint, 0.35 + 0.35 * driftB);
    vec3 edgeTint = mix(prismTint, rimTint, 0.30 + 0.25 * topness);

    vec3 rgb = vec3(0.0);
    float alpha = 0.0;
    if (ubuf.glossOnly > 0.5) {
        // Thin gloss layer above icons: keeps the liquid sheen continuous
        // across the capsule without washing out artwork contrast.
        blend(rgb, alpha, rimTint,
            (rimHot * 0.16 * topness + rim * 0.08 * topness) * glint * rise);
        blend(rgb, alpha, prismTint,
            rimHot * 0.10 * topness * (0.35 + 0.65 * driftB) * rise);
        blend(rgb, alpha, rimTint,
            glossLine * 0.055 * (0.45 + 0.55 * topness) * rise);
        blend(rgb, alpha, prismTint,
            caustic * rim * 0.095 * rise);
        blend(rgb, alpha, edgeTint,
            sweep * (glossLine * 0.060 + rim * 0.080) * rise);
        float overlayAlpha = clamp(alpha, 0.0, 0.34) * inside * ubuf.qt_Opacity;
        fragColor = vec4(rgb * inside * ubuf.qt_Opacity, overlayAlpha);
        return;
    }

    blend(rgb, alpha, rimTint,
        (rimHot * (0.36 * topness + 0.14 * sideGlint) + rim * 0.16 * topness) * glint * rise);
    blend(rgb, alpha, prismTint,
        rimHot * 0.16 * topness * (0.35 + 0.65 * driftB) * rise);
    blend(rgb, alpha, rimTint,
        glossLine * (0.08 + 0.07 * rim) * (0.45 + 0.55 * topness) * rise);
    blend(rgb, alpha, prismTint,
        (caustic * rim * 0.30 + glow * 0.08 * topness) * rise);
    blend(rgb, alpha, rimTint,
        sweep * (glossLine * 0.065 + rim * 0.14) * rise);
    blend(rgb, alpha, edgeTint, sweep * rim * 0.085 * rise);
    blend(rgb, alpha, prismTint, lowerGlowLine * rim * 0.13);
    blend(rgb, alpha, shadeTint, rim * (0.24 + 0.40 * bottomness) * (1.0 - 0.35 * topness));

    float opacity = clamp(alpha, 0.0, 0.72) * inside * ubuf.qt_Opacity;
    fragColor = vec4(rgb * inside * ubuf.qt_Opacity, opacity);
}
