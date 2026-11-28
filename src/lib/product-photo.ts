import sharp from "sharp";

export const PHOTO_SIZE = 480;

/**
 * Turn any photo into a square WebP that fills its card. The crop follows the most interesting part of
 * the picture (sharp's "attention" strategy: faces, edges, colour), so a wide photo loses its dull edges
 * and not the product. A phone shows it at 150-200 px, so 480 stays sharp on a 2x screen while the file
 * stays near 10-20 KB, which is what makes the catalogue fast on 3G.
 */
export async function toProductPhoto(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate() // honour the phone's orientation flag
    .resize(PHOTO_SIZE, PHOTO_SIZE, { fit: "cover", position: sharp.strategy.attention })
    .flatten({ background: "#ffffff" }) // see-through areas become white, not black
    .webp({ quality: 78, effort: 5 })
    .toBuffer();
}
