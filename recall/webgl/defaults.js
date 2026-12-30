/* @ybouane/liquidglass 1.0.3 • MIT • see ../licenses/ybouane-liquidglass.txt. Modified for Recall. */
/**
 * Default configuration values for the liquid glass effect.
 * These can be overridden per-element via dataset.config (JSON string)
 * or globally via LiquidGlass.init({ defaults: { ... } }).
 */
export const DEFAULTS = {
  blurAmount: 0.0,
  refraction: 0.69,
  chromAberration: 0.05,
  edgeHighlight: 0.05,
  specular: 0.0,
  fresnel: 1.0,
  distortion: 0.0,
  cornerRadius: 65,
  zRadius: 40,
  opacity: 1.0,
  saturation: 0.0,
  tintStrength: 0.0,
  brightness: 0.0,
  shadowOpacity: 0.3,
  shadowSpread: 10,
  shadowOffsetY: 1,
  floating: false,
  button: false,
  bevelMode: 0,
};
/** Number of Gaussian blur passes (higher = smoother but slower) */
export const BLUR_ITERATIONS = 3;
/** Extra padding around each panel for rendering the drop shadow (px) */
export const SHADOW_PAD = 20;
