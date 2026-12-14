// Reduce una foto a un tamaño pequeño para guardarla dentro del propio personaje.
export function resizePhoto(file, max = 360, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Ese archivo no parece una imagen.'));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
        const out = Math.min(max, side);
        const c = document.createElement('canvas');
        c.width = out; c.height = out;
        c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, out, out);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
