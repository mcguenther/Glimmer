import sharp from 'sharp';

/** Mean [r, g, b] of a region of the screen. */
export async function colour(page, clip) {
  const { channels } = await sharp(await page.screenshot({ clip })).stats();
  return channels.slice(0, 3).map((channel) => channel.mean);
}
