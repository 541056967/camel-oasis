import { lights, dof, post, palette, QUALITY } from "./render.js";
export const CONFIG = { lights, dof, post, palette };
lights.lantern.intensity = 0;
lights.cutout = { ...lights.cutout, enabled: false };
dof.depthWeight = 1;
dof.ramp = 0.25;
export const qualitySettings = (level) => ({
  ...QUALITY[level],
  shadowMapSize: 1024,
});
// Balance the sand-heavy board for readable race colours.
lights.hemi.intensity = 0.89;
lights.hemi.sky = "#fff6ec";
lights.fill.color = "#e4ebff";
lights.shadow.intensity = 0.82;
lights.shadow.leak = "#ad8661";
post.tint = [0.96, 0.98, 1.04];
post.ao = 0.85;
post.edgeRim = 0.57;
post.contrast = 1.035;
post.exposure = 0.77;
post.grain = 0.004;
