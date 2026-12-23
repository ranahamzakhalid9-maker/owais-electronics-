/** Shrinks a photo in the browser before upload, so shoppers never download a 5 MB camera file. */
export async function shrink(file: File, max: number): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('This file is not a photo the browser can read. Use JPG, PNG or WebP.') })
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Could not process this photo.'))), 'image/webp', 0.84))
}
