/**
 * Canvas work behind AmbientLight.vue. Blur, colour and fade are baked into one small bitmap, so that the
 * breathing animation only changes its opacity. CSS filters and masks would be recomputed on every frame,
 * and canvas `filter` is missing in Safari.
 */

export const loadImage = (url) => new Promise((resolve) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = url;
});

/** The picture as it looks on screen: darkened by its full-frame shades, if it has any. */
export function shaded(picture, shades, width = 320) {
  if (!shades.length) return picture;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(width * picture.naturalHeight / picture.naturalWidth);
  const g = canvas.getContext('2d');
  g.drawImage(picture, 0, 0, canvas.width, canvas.height);
  g.globalCompositeOperation = 'multiply';
  for (const shade of shades) g.drawImage(shade, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** One box blur along the lines of an RGBA bitmap; the edge pixels repeat beyond the edges. */
function boxPass(from, to, length, lines, step, stride, radius) {
  const size = 2 * radius + 1;
  for (let line = 0; line < lines; line++) {
    for (let channel = 0; channel < 3; channel++) {
      const at = (i) => line * stride + Math.min(length - 1, Math.max(0, i)) * step + channel;
      let sum = 0;
      for (let i = -radius; i <= radius; i++) sum += from[at(i)];
      for (let i = 0; i < length; i++) {
        to[at(i)] = sum / size;
        sum += from[at(i + radius + 1)] - from[at(i - radius)];
      }
    }
  }
}

/**
 * Blurs (three box passes, close to a Gaussian), saturates and brightens like the CSS filters of the same
 * names, then sets each pixel's alpha from `alpha(x, y)`. Works in place on opaque RGBA data.
 */
export function bakeLight(data, w, h, { radius, saturation, brightness, alpha }) {
  const spare = new Uint8ClampedArray(data);
  for (let pass = 0; pass < 3; pass++) {
    boxPass(data, spare, w, h, 4, 4 * w, radius);
    boxPass(spare, data, h, w, 4 * w, 4, radius);
  }
  const s = saturation;
  const matrix = [
    [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s],
    [0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
  ];
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      for (let c = 0; c < 3; c++) {
        const [mr, mg, mb] = matrix[c];
        data[i + c] = Math.min(255, Math.max(0, mr * r + mg * g + mb * b)) * brightness;
      }
      data[i + 3] = 255 * alpha(x, y);
    }
  }
}
